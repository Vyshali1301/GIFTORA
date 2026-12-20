/**
 * GIFTORA — AWS Lambda Handler (Node.js 20 ESM)
 *
 * Security & Privacy Guarantees:
 * - Every mutating/private route derives identity strictly from Cognito JWT `sub`.
 * - Active event membership is enforced on private event/preference/wishlist/reveal routes.
 * - Complete Secret Santa assignment maps (`ASSIGNMENT#<giverId>`) are NEVER
 *   returned by any endpoint — not even to the event organizer.
 * - `GET /events/{eventId}/me/assignment` returns ONLY the caller's own recipient
 *   and records `revealedAt` with a conditional UpdateCommand so a concurrent
 *   withdrawal can never be overwritten by a stale reveal.
 * - `PUT /events/{eventId}/me/wishlist` and `/me/preferences` are scoped to `sub`.
 * - `POST /events/{eventId}/withdraw` is idempotent, version-checked with DynamoDB
 *   conditional writes, deletes the withdrawn member's stale assignment record,
 *   and executes Scenarios A/B/C atomically via TransactWrite.
 */

import crypto from 'node:crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  TransactWriteCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';

const TABLE_NAME = process.env.TABLE_NAME;
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || 'https://giftoraa.amplify.app';
const ALLOWED_ORIGINS = new Set([ALLOWED_ORIGIN, 'http://localhost:5173']);

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
});

function resolveCorsOrigin(event) {
  const reqOrigin = event?.headers?.origin || event?.headers?.Origin;
  if (reqOrigin && ALLOWED_ORIGINS.has(reqOrigin)) return reqOrigin;
  return ALLOWED_ORIGIN;
}

function json(statusCode, body, event) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': resolveCorsOrigin(event),
      'Access-Control-Allow-Headers': 'Authorization,Content-Type,Idempotency-Key',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
      Vary: 'Origin',
    },
    body: JSON.stringify(body),
  };
}

function stripKeys(item) {
  if (!item) return item;
  const { PK: _pk, SK: _sk, GSI1PK: _g1p, GSI1SK: _g1s, ...rest } = item;
  return rest;
}

function getCaller(event) {
  const claims = event?.requestContext?.authorizer?.jwt?.claims;
  if (!claims?.sub) return null;
  return {
    userId: claims.sub,
    email: claims.email || '',
    name: claims.name || claims.email || 'Participant',
  };
}

function parseBody(event) {
  if (!event.body) return {};
  try {
    return JSON.parse(event.body);
  } catch {
    return null;
  }
}

function isForbiddenEdge(giverId, receiverId, exclusions) {
  if (giverId === receiverId) return true;
  for (const r of exclusions) {
    if (r.giverId === giverId && r.receiverId === receiverId) return true;
    if (r.bidirectional && r.giverId === receiverId && r.receiverId === giverId) return true;
  }
  return false;
}

function solveMatching(ids, exclusions, pinned = {}, preferred = {}) {
  const activeSet = new Set(ids);
  const used = new Set();
  const result = {};

  for (const [g, r] of Object.entries(pinned)) {
    if (!activeSet.has(g) || !activeSet.has(r)) return null;
    if (isForbiddenEdge(g, r, exclusions) || used.has(r)) return null;
    result[g] = r;
    used.add(r);
  }

  const remaining = ids.filter((id) => !(id in result));
  const candidates = new Map();

  for (const g of remaining) {
    const allowed = ids.filter((r) => !used.has(r) && !isForbiddenEdge(g, r, exclusions));
    if (allowed.length === 0) return null;
    const pref = preferred[g];
    const rest = allowed.filter((r) => r !== pref);
    for (let i = rest.length - 1; i > 0; i--) {
      const j = crypto.randomInt(i + 1);
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    candidates.set(g, pref && allowed.includes(pref) ? [pref, ...rest] : rest);
  }

  const ordered = [...remaining].sort(
    (a, b) => candidates.get(a).length - candidates.get(b).length
  );

  function backtrack(idx) {
    if (idx === ordered.length) return true;
    const g = ordered[idx];
    for (const r of candidates.get(g)) {
      if (used.has(r)) continue;
      result[g] = r;
      used.add(r);
      let viable = true;
      for (let j = idx + 1; j < ordered.length; j++) {
        if (!candidates.get(ordered[j]).some((opt) => !used.has(opt))) {
          viable = false;
          break;
        }
      }
      if (viable && backtrack(idx + 1)) return true;
      delete result[g];
      used.delete(r);
    }
    return false;
  }

  return backtrack(0) ? result : null;
}

function verifyMatching(ids, assignments, exclusions) {
  const idSet = new Set(ids);
  if (idSet.size < 2) return false;
  if (Object.keys(assignments).length !== idSet.size) return false;
  const receivers = new Set();
  for (const [g, r] of Object.entries(assignments)) {
    if (!idSet.has(g) || !idSet.has(r)) return false;
    if (isForbiddenEdge(g, r, exclusions)) return false;
    if (receivers.has(r)) return false;
    receivers.add(r);
  }
  return receivers.size === idSet.size;
}

async function loadEventBundle(eventId, ddb) {
  const items = [];
  let lastKey;
  do {
    const res = await ddb.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: 'PK = :pk',
        ExpressionAttributeValues: { ':pk': `EVENT#${eventId}` },
        ExclusiveStartKey: lastKey,
      })
    );
    if (res.Items) items.push(...res.Items);
    lastKey = res.LastEvaluatedKey;
  } while (lastKey);

  const meta = items.find((i) => i.SK === 'META');
  const members = items.filter((i) => i.SK.startsWith('MEMBER#'));
  const exclusions = items.filter((i) => i.SK.startsWith('EXCLUSION#'));
  const assignments = items.filter((i) => i.SK.startsWith('ASSIGNMENT#'));
  const audits = items.filter((i) => i.SK.startsWith('AUDIT#'));
  return { meta, members, exclusions, assignments, audits };
}

async function requireActiveMember(eventId, userId, ddb) {
  const res = await ddb.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: { PK: `EVENT#${eventId}`, SK: `MEMBER#${userId}` },
    })
  );
  if (!res.Item || res.Item.status === 'withdrawn') {
    return null;
  }
  return res.Item;
}

export async function handler(event) {
  return handleRequest(event, ddb);
}

/** Testable entry point accepting an injected DynamoDB DocumentClient-compatible client. */
export function createHandler(client) {
  return (event) => handleRequest(event, client);
}

async function handleRequest(event, ddb) {
  const method = event?.requestContext?.http?.method;
  const path = event?.routeKey || '';

  if (method === 'OPTIONS') return json(204, {}, event);
  if (path === 'GET /health') {
    return json(
      200,
      { ok: true, service: 'giftora-api', timestamp: new Date().toISOString() },
      event
    );
  }

  const caller = getCaller(event);
  if (!caller) return json(401, { error: 'Authentication required.' }, event);

  const body = parseBody(event);
  if (body === null) return json(400, { error: 'Invalid JSON request body.' }, event);

  const eventId = event?.pathParameters?.eventId;

  // POST /events
  if (path === 'POST /events') {
    if (!body.name || typeof body.name !== 'string') {
      return json(400, { error: 'Event name is required.' }, event);
    }
    const newId = crypto.randomUUID();
    const inviteCode = `GIFT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const now = new Date().toISOString();

    await ddb.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Put: {
              TableName: TABLE_NAME,
              Item: {
                PK: `EVENT#${newId}`,
                SK: 'META',
                GSI1PK: `INVITE#${inviteCode}`,
                GSI1SK: `EVENT#${newId}`,
                id: newId,
                name: body.name.trim(),
                description: (body.description || '').trim(),
                eventDate: body.eventDate || '',
                exchangeDate: body.exchangeDate || '',
                budgetMin: Number(body.budgetMin || 0),
                budgetMax: Number(body.budgetMax || 0),
                currency: body.currency || 'USD',
                deliveryMode: body.deliveryMode || 'in-person',
                participantLimit: Number(body.participantLimit || 20),
                inviteCode,
                organizerId: caller.userId,
                matchingStatus: 'not-run',
                activeMemberCount: 1,
                version: 1,
                createdAt: now,
              },
            },
          },
          {
            Put: {
              TableName: TABLE_NAME,
              Item: {
                PK: `EVENT#${newId}`,
                SK: `MEMBER#${caller.userId}`,
                GSI1PK: `USER#${caller.userId}`,
                GSI1SK: `EVENT#${newId}`,
                userId: caller.userId,
                name: caller.name,
                email: caller.email,
                role: 'host',
                status: 'joined',
                joinedAt: now,
              },
            },
          },
        ],
      })
    );

    return json(201, { id: newId, inviteCode, version: 1, matchingStatus: 'not-run' }, event);
  }

  // POST /events/join — atomic transactional join with status, limit, duplicate & withdrawn guards
  if (path === 'POST /events/join') {
    const code = String(body.inviteCode || '').trim().toUpperCase();
    if (!code) return json(400, { error: 'Invitation code is required.' }, event);

    const lookup = await ddb.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :pk',
        ExpressionAttributeValues: { ':pk': `INVITE#${code}` },
        Limit: 1,
      })
    );
    const gsiMeta = lookup.Items?.[0];
    if (!gsiMeta) return json(404, { error: 'No event found for that invitation code.' }, event);

    // Strongly consistent reads from the base table (GSI1 is eventually consistent)
    const [metaRes, existingMemberRes] = await Promise.all([
      ddb.send(
        new GetCommand({
          TableName: TABLE_NAME,
          Key: { PK: `EVENT#${gsiMeta.id}`, SK: 'META' },
        })
      ),
      ddb.send(
        new GetCommand({
          TableName: TABLE_NAME,
          Key: { PK: `EVENT#${gsiMeta.id}`, SK: `MEMBER#${caller.userId}` },
        })
      ),
    ]);

    const meta = metaRes.Item;
    if (!meta) return json(404, { error: 'No event found for that invitation code.' }, event);

    const existingMember = existingMemberRes.Item;
    if (existingMember) {
      if (existingMember.status === 'withdrawn') {
        return json(
          409,
          { error: 'You previously withdrew from this event and cannot rejoin using this invitation code.' },
          event
        );
      }
      return json(
        409,
        { error: 'You are already an active member of this event.' },
        event
      );
    }

    if (meta.matchingStatus === 'matched') {
      return json(
        409,
        { error: 'Matching is already sealed for this event, so new participants cannot join.' },
        event
      );
    }

    const participantLimit = Number(meta.participantLimit || 20);
    let currentActiveCount = meta.activeMemberCount;
    if (typeof currentActiveCount !== 'number') {
      // Legacy event fallback: count active MEMBER# rows directly
      const bundle = await loadEventBundle(meta.id, ddb);
      currentActiveCount = bundle.members.filter((m) => m.status !== 'withdrawn').length;
    }

    if (currentActiveCount >= participantLimit) {
      return json(
        409,
        { error: `This event has reached its participant limit (${participantLimit}).` },
        event
      );
    }

    const expectedVersion = meta.version || 1;
    const now = new Date().toISOString();

    try {
      await ddb.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Update: {
                TableName: TABLE_NAME,
                Key: { PK: `EVENT#${meta.id}`, SK: 'META' },
                UpdateExpression: 'SET activeMemberCount = :nextCount, #version = :nextVersion',
                ConditionExpression:
                  'attribute_exists(PK) AND matchingStatus = :notRun AND #version = :expectedVersion AND (attribute_not_exists(activeMemberCount) OR activeMemberCount < :limit)',
                ExpressionAttributeNames: { '#version': 'version' },
                ExpressionAttributeValues: {
                  ':nextCount': currentActiveCount + 1,
                  ':nextVersion': expectedVersion + 1,
                  ':notRun': 'not-run',
                  ':expectedVersion': expectedVersion,
                  ':limit': participantLimit,
                },
              },
            },
            {
              Put: {
                TableName: TABLE_NAME,
                Item: {
                  PK: `EVENT#${meta.id}`,
                  SK: `MEMBER#${caller.userId}`,
                  GSI1PK: `USER#${caller.userId}`,
                  GSI1SK: `EVENT#${meta.id}`,
                  userId: caller.userId,
                  name: caller.name,
                  email: caller.email,
                  role: 'member',
                  status: 'joined',
                  joinedAt: now,
                },
                ConditionExpression: 'attribute_not_exists(PK)',
              },
            },
          ],
        })
      );
    } catch (err) {
      if (err.name === 'TransactionCanceledException') {
        const reasons = err.CancellationReasons || [];
        const memberConflict = reasons[1]?.Code === 'ConditionalCheckFailed';
        if (memberConflict) {
          const recheck = await ddb.send(
            new GetCommand({
              TableName: TABLE_NAME,
              Key: { PK: `EVENT#${meta.id}`, SK: `MEMBER#${caller.userId}` },
            })
          );
          if (recheck.Item?.status === 'withdrawn') {
            return json(
              409,
              { error: 'You previously withdrew from this event and cannot rejoin using this invitation code.' },
              event
            );
          }
          return json(409, { error: 'You are already an active member of this event.' }, event);
        }

        const latestMeta = (
          await ddb.send(
            new GetCommand({
              TableName: TABLE_NAME,
              Key: { PK: `EVENT#${meta.id}`, SK: 'META' },
            })
          )
        ).Item;
        if (latestMeta?.matchingStatus === 'matched') {
          return json(
            409,
            { error: 'Matching is already sealed for this event, so new participants cannot join.' },
            event
          );
        }
        if (
          typeof latestMeta?.activeMemberCount === 'number' &&
          latestMeta.activeMemberCount >= Number(latestMeta.participantLimit || participantLimit)
        ) {
          return json(
            409,
            { error: `This event has reached its participant limit (${participantLimit}).` },
            event
          );
        }
        return json(
          409,
          { error: 'This event was updated concurrently. Please retry joining.' },
          event
        );
      }
      throw err;
    }

    return json(200, { eventId: meta.id, name: meta.name, inviteCode: meta.inviteCode }, event);
  }

  // GET /events (caller's events only)
  if (path === 'GET /events') {
    const memberships = await ddb.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :pk AND begins_with(GSI1SK, :sk)',
        ExpressionAttributeValues: { ':pk': `USER#${caller.userId}`, ':sk': 'EVENT#' },
      })
    );
    return json(
      200,
      {
        events: (memberships.Items || []).map((m) => ({
          eventId: m.PK.replace('EVENT#', ''),
          role: m.role,
          status: m.status,
        })),
      },
      event
    );
  }

  if (!eventId) return json(400, { error: 'Missing eventId.' }, event);

  // GET /events/{eventId} — NEVER returns assignments, private wishlists, or raw DDB keys
  if (path === 'GET /events/{eventId}') {
    const { meta, members, exclusions, audits } = await loadEventBundle(eventId, ddb);
    if (!meta) return json(404, { error: 'Event not found.' }, event);
    const isMember = members.some((m) => m.userId === caller.userId);
    if (!isMember) return json(403, { error: 'You are not a member of this event.' }, event);

    return json(
      200,
      {
        event: stripKeys(meta),
        participants: members.map((m) => ({
          id: m.userId,
          name: m.name,
          role: m.role,
          status: m.status,
        })),
        exclusions: exclusions.map(stripKeys),
        auditLog: audits.map(stripKeys),
      },
      event
    );
  }

  // GET /events/{eventId}/me/preferences (strictly self-scoped + active member)
  if (path === 'GET /events/{eventId}/me/preferences') {
    const member = await requireActiveMember(eventId, caller.userId, ddb);
    if (!member) {
      return json(403, { error: 'Only active event members can view preferences.' }, event);
    }
    const res = await ddb.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { PK: `EVENT#${eventId}`, SK: `PREFS#${caller.userId}` },
      })
    );
    const item = res.Item;
    return json(
      200,
      {
        preferences: item?.preferences ?? null,
        updatedAt: item?.updatedAt ?? null,
      },
      event
    );
  }

  // PUT /events/{eventId}/me/preferences (strictly self-scoped + active member)
  if (path === 'PUT /events/{eventId}/me/preferences') {
    const member = await requireActiveMember(eventId, caller.userId, ddb);
    if (!member) {
      return json(403, { error: 'Only active event members can update preferences.' }, event);
    }
    await ddb.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: {
          PK: `EVENT#${eventId}`,
          SK: `PREFS#${caller.userId}`,
          ownerId: caller.userId,
          preferences: body.preferences || {},
          updatedAt: new Date().toISOString(),
        },
      })
    );
    return json(200, { ok: true }, event);
  }

  // GET /events/{eventId}/me/wishlist (strictly self-scoped + active member)
  if (path === 'GET /events/{eventId}/me/wishlist') {
    const member = await requireActiveMember(eventId, caller.userId, ddb);
    if (!member) {
      return json(403, { error: 'Only active event members can view their wishlist.' }, event);
    }
    const res = await ddb.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { PK: `EVENT#${eventId}`, SK: `WISHLIST#${caller.userId}` },
      })
    );
    const item = res.Item;
    return json(
      200,
      {
        items: Array.isArray(item?.items) ? item.items : [],
        updatedAt: item?.updatedAt ?? null,
      },
      event
    );
  }

  // PUT /events/{eventId}/me/wishlist (strictly self-scoped + active member)
  if (path === 'PUT /events/{eventId}/me/wishlist') {
    const member = await requireActiveMember(eventId, caller.userId, ddb);
    if (!member) {
      return json(403, { error: 'Only active event members can update their wishlist.' }, event);
    }
    await ddb.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: {
          PK: `EVENT#${eventId}`,
          SK: `WISHLIST#${caller.userId}`,
          ownerId: caller.userId,
          items: Array.isArray(body.items) ? body.items : [],
          updatedAt: new Date().toISOString(),
        },
      })
    );
    return json(200, { ok: true }, event);
  }

  // POST /events/{eventId}/exclusions (organizer only, validated)
  if (path === 'POST /events/{eventId}/exclusions') {
    const { meta, members, exclusions } = await loadEventBundle(eventId, ddb);
    if (!meta) return json(404, { error: 'Event not found.' }, event);
    if (meta.organizerId !== caller.userId) {
      return json(403, { error: 'Only the event organizer can manage exclusions.' }, event);
    }
    const { giverId, receiverId, bidirectional } = body;
    if (!giverId || !receiverId) {
      return json(400, { error: 'Both giverId and receiverId are required.' }, event);
    }
    if (giverId === receiverId) {
      return json(400, { error: 'Self-assignment is always prevented automatically.' }, event);
    }
    const memberIds = new Set(members.map((m) => m.userId));
    if (!memberIds.has(giverId) || !memberIds.has(receiverId)) {
      return json(400, { error: 'Both participants must belong to this event.' }, event);
    }
    const dup = exclusions.some(
      (r) =>
        (r.giverId === giverId && r.receiverId === receiverId) ||
        (r.bidirectional && r.giverId === receiverId && r.receiverId === giverId)
    );
    if (dup) {
      return json(409, { error: 'That exclusion rule already exists.' }, event);
    }
    const ruleId = crypto.randomUUID();
    await ddb.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: {
          PK: `EVENT#${eventId}`,
          SK: `EXCLUSION#${ruleId}`,
          id: ruleId,
          giverId,
          receiverId,
          bidirectional: Boolean(bidirectional),
          createdAt: new Date().toISOString(),
        },
      })
    );
    return json(201, { id: ruleId }, event);
  }

  // POST /events/{eventId}/match (organizer only — server-side solver, atomic write)
  if (path === 'POST /events/{eventId}/match') {
    const { meta, members, exclusions, assignments } = await loadEventBundle(eventId, ddb);
    if (!meta) return json(404, { error: 'Event not found.' }, event);
    if (meta.organizerId !== caller.userId) {
      return json(403, { error: 'Only the event organizer can run matching.' }, event);
    }

    const activeIds = members.filter((m) => m.status !== 'withdrawn').map((m) => m.userId);
    if (activeIds.length < 2) {
      return json(400, { error: 'At least 2 active participants are required.' }, event);
    }

    const activeSet = new Set(activeIds);
    const activeExclusions = exclusions.filter(
      (r) => activeSet.has(r.giverId) && activeSet.has(r.receiverId)
    );
    const solution = solveMatching(activeIds, activeExclusions);
    if (!solution || !verifyMatching(activeIds, solution, activeExclusions)) {
      return json(
        409,
        { error: 'No valid matching exists with the current exclusions.' },
        event
      );
    }

    const now = new Date().toISOString();
    const staleDeletes = assignments
      .filter((a) => !activeSet.has(a.giverId))
      .map((a) => ({
        Delete: {
          TableName: TABLE_NAME,
          Key: { PK: `EVENT#${eventId}`, SK: `ASSIGNMENT#${a.giverId}` },
        },
      }));

    const transactItems = [
      {
        Put: {
          TableName: TABLE_NAME,
          Item: {
            ...meta,
            matchingStatus: 'matched',
            matchedAt: now,
            version: (meta.version || 1) + 1,
          },
          ConditionExpression: 'version = :expected',
          ExpressionAttributeValues: { ':expected': meta.version || 1 },
        },
      },
      ...staleDeletes,
      ...Object.entries(solution).map(([giverId, receiverId]) => ({
        Put: {
          TableName: TABLE_NAME,
          Item: {
            PK: `EVENT#${eventId}`,
            SK: `ASSIGNMENT#${giverId}`,
            giverId,
            receiverId,
            revealedAt: null,
            updatedAt: now,
          },
        },
      })),
    ];

    await ddb.send(new TransactWriteCommand({ TransactItems: transactItems }));
    // Never return the full assignment map!
    return json(
      200,
      {
        ok: true,
        matchingStatus: 'matched',
        matchedAt: now,
        activeCount: activeIds.length,
        version: (meta.version || 1) + 1,
      },
      event
    );
  }

  // GET /events/{eventId}/me/assignment (caller's own assignment ONLY; conditional reveal stamp)
  if (path === 'GET /events/{eventId}/me/assignment') {
    const member = await requireActiveMember(eventId, caller.userId, ddb);
    if (!member) {
      return json(403, { error: 'Only active event members can view an assignment.' }, event);
    }

    const res = await ddb.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { PK: `EVENT#${eventId}`, SK: `ASSIGNMENT#${caller.userId}` },
      })
    );
    const assignment = res.Item;
    if (!assignment) {
      return json(404, { error: 'No active assignment found for your account.' }, event);
    }

    const now = new Date().toISOString();
    let effectiveRevealedAt = assignment.revealedAt || null;
    if (!effectiveRevealedAt) {
      try {
        await ddb.send(
          new UpdateCommand({
            TableName: TABLE_NAME,
            Key: { PK: `EVENT#${eventId}`, SK: `ASSIGNMENT#${caller.userId}` },
            UpdateExpression: 'SET revealedAt = :now',
            ConditionExpression:
              'attribute_exists(PK) AND receiverId = :expectedReceiver AND (attribute_not_exists(revealedAt) OR revealedAt = :nullVal)',
            ExpressionAttributeValues: {
              ':now': now,
              ':expectedReceiver': assignment.receiverId,
              ':nullVal': null,
            },
          })
        );
        effectiveRevealedAt = now;
      } catch (err) {
        if (err.name === 'ConditionalCheckFailedException') {
          return json(
            409,
            {
              error:
                'Your assignment was just updated by a withdrawal or rematch. Please refresh to view your current recipient.',
            },
            event
          );
        }
        throw err;
      }
    }

    const [recipientMeta, recipientPrefs, recipientWishlist] = await Promise.all([
      ddb.send(
        new GetCommand({
          TableName: TABLE_NAME,
          Key: { PK: `EVENT#${eventId}`, SK: `MEMBER#${assignment.receiverId}` },
        })
      ),
      ddb.send(
        new GetCommand({
          TableName: TABLE_NAME,
          Key: { PK: `EVENT#${eventId}`, SK: `PREFS#${assignment.receiverId}` },
        })
      ),
      ddb.send(
        new GetCommand({
          TableName: TABLE_NAME,
          Key: { PK: `EVENT#${eventId}`, SK: `WISHLIST#${assignment.receiverId}` },
        })
      ),
    ]);

    return json(
      200,
      {
        recipient: {
          id: assignment.receiverId,
          name: recipientMeta.Item?.name || 'Secret Recipient',
          preferences: recipientPrefs.Item?.preferences || null,
          wishlist: recipientWishlist.Item?.items || [],
        },
        revealedAt: effectiveRevealedAt,
      },
      event
    );
  }

  // POST /events/{eventId}/withdraw (idempotent, optimistic concurrency, Scenarios A/B/C)
  if (path === 'POST /events/{eventId}/withdraw') {
    const idempotencyKey =
      event?.headers?.['idempotency-key'] ||
      event?.headers?.['Idempotency-Key'] ||
      body.idempotencyKey;
    if (!idempotencyKey) return json(400, { error: 'Idempotency-Key is required.' }, event);

    const { meta, members, exclusions, assignments } = await loadEventBundle(eventId, ddb);
    if (!meta) return json(404, { error: 'Event not found.' }, event);

    const targetId = body.participantId || caller.userId;
    if (targetId !== caller.userId && meta.organizerId !== caller.userId) {
      return json(
        403,
        { error: 'Only the participant or event organizer can record withdrawal.' },
        event
      );
    }

    // Check idempotency record
    const priorIdem = await ddb.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { PK: `EVENT#${eventId}`, SK: `IDEMPOTENCY#${idempotencyKey}` },
      })
    );
    if (priorIdem.Item) {
      return json(200, { ...priorIdem.Item.response, idempotentReplay: true }, event);
    }

    if (body.expectedVersion !== undefined && body.expectedVersion !== meta.version) {
      return json(409, { error: 'Version conflict. Refresh and retry.' }, event);
    }

    const targetMember = members.find((m) => m.userId === targetId);
    if (!targetMember) return json(404, { error: 'Participant not found.' }, event);
    if (targetMember.status === 'withdrawn') {
      return json(409, { error: 'Participant has already withdrawn.' }, event);
    }

    const activeIds = members
      .filter((m) => m.userId !== targetId && m.status !== 'withdrawn')
      .map((m) => m.userId);
    const activeSet = new Set(activeIds);
    const filteredExclusions = exclusions.filter(
      (r) => activeSet.has(r.giverId) && activeSet.has(r.receiverId)
    );

    const currentMap = {};
    const revealedIds = [];
    for (const a of assignments) {
      currentMap[a.giverId] = a.receiverId;
      if (a.revealedAt && a.giverId !== targetId && activeSet.has(a.giverId)) {
        revealedIds.push(a.giverId);
      }
    }

    const policy =
      body.policy === 'controlled-rematch' ? 'controlled-rematch' : 'preserve-revealed';
    const now = new Date().toISOString();
    let scenario = 'before-matching';
    let strategy = 'removed-before-matching';
    let nextAssignments = {};
    let affectedIds = [];
    let preservedRevealCount = 0;

    if (meta.matchingStatus === 'matched' && assignments.length > 0) {
      if (activeIds.length < 2) {
        return json(
          409,
          { error: 'Removing this participant leaves fewer than 2 active members.' },
          event
        );
      }
      if (revealedIds.length === 0) {
        scenario = 'after-matching-no-reveals';
        strategy = 'full-rematch-unrevealed';
        nextAssignments = solveMatching(activeIds, filteredExclusions);
        if (!nextAssignments || !verifyMatching(activeIds, nextAssignments, filteredExclusions)) {
          return json(
            409,
            { error: 'No valid rematch exists with current exclusions.' },
            event
          );
        }
        affectedIds = activeIds.filter((id) => currentMap[id] !== nextAssignments[id]);
      } else {
        scenario = 'after-matching-partial-reveal';

        // Fast Path C1: Minimal cycle splice (giverOfWithdrawn -> receiverOfWithdrawn)
        const giverOfWithdrawn = Object.keys(currentMap).find(
          (g) => currentMap[g] === targetId
        );
        const receiverOfWithdrawn = currentMap[targetId];
        let usedMinimalSplice = false;

        if (
          giverOfWithdrawn &&
          receiverOfWithdrawn &&
          activeSet.has(giverOfWithdrawn) &&
          activeSet.has(receiverOfWithdrawn) &&
          !isForbiddenEdge(giverOfWithdrawn, receiverOfWithdrawn, filteredExclusions)
        ) {
          const spliced = {};
          for (const id of activeIds) spliced[id] = currentMap[id];
          spliced[giverOfWithdrawn] = receiverOfWithdrawn;

          const allNonWithdrawnRevealsPreserved = revealedIds
            .filter((id) => id !== giverOfWithdrawn)
            .every((id) => spliced[id] === currentMap[id]);

          if (
            allNonWithdrawnRevealsPreserved &&
            verifyMatching(activeIds, spliced, filteredExclusions)
          ) {
            strategy = 'minimal-splice';
            nextAssignments = spliced;
            affectedIds = [giverOfWithdrawn];
            preservedRevealCount = revealedIds.filter(
              (id) => spliced[id] === currentMap[id]
            ).length;
            usedMinimalSplice = true;
          }
        }

        if (!usedMinimalSplice) {
          const pinned = {};
          for (const g of revealedIds) {
            if (activeSet.has(currentMap[g])) pinned[g] = currentMap[g];
          }
          const resolved = solveMatching(activeIds, filteredExclusions, pinned, currentMap);
          if (resolved && verifyMatching(activeIds, resolved, filteredExclusions)) {
            strategy = 'constrained-resolve-preserved-revealed';
            nextAssignments = resolved;
            affectedIds = activeIds.filter((id) => currentMap[id] !== nextAssignments[id]);
            preservedRevealCount = Object.keys(pinned).length;
          } else if (policy !== 'controlled-rematch') {
            return json(
              409,
              {
                error:
                  'Preserving all revealed assignments is mathematically impossible. Organizer authorization is required for a controlled rematch.',
                requiresOrganizerAction: true,
              },
              event
            );
          } else {
            strategy = 'controlled-rematch';
            nextAssignments = solveMatching(activeIds, filteredExclusions);
            if (
              !nextAssignments ||
              !verifyMatching(activeIds, nextAssignments, filteredExclusions)
            ) {
              return json(
                409,
                { error: 'No valid rematch exists with current exclusions.' },
                event
              );
            }
            affectedIds = activeIds.filter((id) => currentMap[id] !== nextAssignments[id]);
            preservedRevealCount = revealedIds.filter(
              (id) => nextAssignments[id] === currentMap[id]
            ).length;
          }
        }
      }
    }

    const responsePayload = {
      ok: true,
      scenario,
      strategy,
      affectedParticipantCount: affectedIds.length,
      preservedRevealCount,
      newVersion: (meta.version || 1) + 1,
    };

    const auditId = crypto.randomUUID();
    const deleteWithdrawnAssignment = assignments.some((a) => a.giverId === targetId)
      ? [
          {
            Delete: {
              TableName: TABLE_NAME,
              Key: { PK: `EVENT#${eventId}`, SK: `ASSIGNMENT#${targetId}` },
            },
          },
        ]
      : [];

    const transactItems = [
      {
        Put: {
          TableName: TABLE_NAME,
          Item: { ...meta, activeMemberCount: activeIds.length, version: (meta.version || 1) + 1 },
          ConditionExpression: 'version = :expected',
          ExpressionAttributeValues: { ':expected': meta.version || 1 },
        },
      },
      {
        Put: {
          TableName: TABLE_NAME,
          Item: { ...targetMember, status: 'withdrawn', withdrawnAt: now },
        },
      },
      ...deleteWithdrawnAssignment,
      {
        Put: {
          TableName: TABLE_NAME,
          Item: {
            PK: `EVENT#${eventId}`,
            SK: `AUDIT#${now}#${auditId}`,
            id: auditId,
            scenario,
            strategy,
            withdrawnParticipantName: targetMember.name,
            affectedParticipantCount: affectedIds.length,
            preservedRevealCount,
            timestamp: now,
          },
        },
      },
      {
        Put: {
          TableName: TABLE_NAME,
          Item: {
            PK: `EVENT#${eventId}`,
            SK: `IDEMPOTENCY#${idempotencyKey}`,
            response: responsePayload,
            createdAt: now,
          },
        },
      },
      ...Object.entries(nextAssignments).map(([giverId, receiverId]) => ({
        Put: {
          TableName: TABLE_NAME,
          Item: {
            PK: `EVENT#${eventId}`,
            SK: `ASSIGNMENT#${giverId}`,
            giverId,
            receiverId,
            revealedAt:
              (strategy === 'minimal-splice' ||
                strategy === 'constrained-resolve-preserved-revealed') &&
              currentMap[giverId] === receiverId
                ? assignments.find((a) => a.giverId === giverId)?.revealedAt || null
                : null,
            updatedAt: now,
          },
        },
      })),
      ...affectedIds.map((pid) => ({
        Put: {
          TableName: TABLE_NAME,
          Item: {
            PK: `EVENT#${eventId}`,
            SK: `NOTIF#${pid}#${now}`,
            recipientId: pid,
            title: 'Your Secret Santa Assignment Was Updated',
            message:
              'A participant withdrew from the circle. Please open your private reveal card to check your current status.',
            createdAt: now,
            read: false,
          },
        },
      })),
    ];

    await ddb.send(new TransactWriteCommand({ TransactItems: transactItems }));
    return json(200, responsePayload, event);
  }

  // GET /events/{eventId}/me/notifications (caller only)
  if (path === 'GET /events/{eventId}/me/notifications') {
    const member = await requireActiveMember(eventId, caller.userId, ddb);
    if (!member) {
      return json(403, { error: 'Only active event members can view notifications.' }, event);
    }
    const res = await ddb.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
        ExpressionAttributeValues: {
          ':pk': `EVENT#${eventId}`,
          ':sk': `NOTIF#${caller.userId}#`,
        },
      })
    );
    return json(200, { notifications: (res.Items || []).map(stripKeys) }, event);
  }

  return json(404, { error: 'Route not found.' }, event);
}
