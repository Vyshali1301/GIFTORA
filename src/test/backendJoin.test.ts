import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock AWS SDK modules so Vitest imports and executes the real backend/src/handler.mjs
vi.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: class MockDynamoDBClient {},
}));

vi.mock('@aws-sdk/lib-dynamodb', () => {
  class BaseCmd {
    input: Record<string, unknown>;
    __type: string;
    constructor(input: Record<string, unknown>, type: string) {
      this.input = input;
      this.__type = type;
    }
  }
  return {
    DynamoDBDocumentClient: { from: (c: unknown) => c },
    GetCommand: class GetCommand extends BaseCmd {
      constructor(input: Record<string, unknown>) {
        super(input, 'Get');
      }
    },
    PutCommand: class PutCommand extends BaseCmd {
      constructor(input: Record<string, unknown>) {
        super(input, 'Put');
      }
    },
    QueryCommand: class QueryCommand extends BaseCmd {
      constructor(input: Record<string, unknown>) {
        super(input, 'Query');
      }
    },
    UpdateCommand: class UpdateCommand extends BaseCmd {
      constructor(input: Record<string, unknown>) {
        super(input, 'Update');
      }
    },
    TransactWriteCommand: class TransactWriteCommand extends BaseCmd {
      constructor(input: Record<string, unknown>) {
        super(input, 'TransactWrite');
      }
    },
  };
});

// @ts-expect-error ESM Lambda handler has no standalone .d.ts file
import { createHandler } from '../../backend/src/handler.mjs';

interface StoreItem {
  PK: string;
  SK: string;
  GSI1PK?: string;
  GSI1SK?: string;
  [k: string]: unknown;
}

class InMemoryDynamoClient {
  items = new Map<string, StoreItem>();
  private keyOf(pk: string, sk: string) {
    return `${pk}||${sk}`;
  }
  put(item: StoreItem) {
    this.items.set(this.keyOf(item.PK, item.SK), { ...item });
  }
  get(pk: string, sk: string) {
    return this.items.get(this.keyOf(pk, sk));
  }

  async send(cmd: { __type?: string; input?: Record<string, any> }) {
    const inp = cmd?.input ?? (cmd as Record<string, any>);
    const kind =
      cmd?.__type ||
      (inp.TransactItems
        ? 'TransactWrite'
        : inp.KeyConditionExpression
          ? 'Query'
          : inp.UpdateExpression
            ? 'Update'
            : inp.Item
              ? 'Put'
              : inp.Key
                ? 'Get'
                : 'Unknown');

    if (kind === 'Query') {
      const { IndexName, ExpressionAttributeValues } = inp;
      if (IndexName === 'GSI1') {
        const pk = ExpressionAttributeValues[':pk'];
        const found = Array.from(this.items.values()).filter((i) => i.GSI1PK === pk);
        return { Items: found };
      }
      const pk = ExpressionAttributeValues[':pk'];
      const found = Array.from(this.items.values()).filter((i) => i.PK === pk);
      return { Items: found };
    }

    if (kind === 'Get') {
      const { Key } = inp;
      return { Item: this.get(Key.PK, Key.SK) };
    }

    if (kind === 'TransactWrite') {
      const transactItems: any[] = inp.TransactItems;
      const reasons: { Code: string }[] = [];
      let failed = false;

      // Validate all conditions atomically before mutating state
      for (const tx of transactItems) {
        if (tx.Update) {
          const { Key, ConditionExpression, ExpressionAttributeValues } = tx.Update;
          const existing = this.get(Key.PK, Key.SK);
          let ok = Boolean(existing);
          if (ok && ConditionExpression?.includes('matchingStatus = :notRun')) {
            ok = ok && existing!.matchingStatus === ExpressionAttributeValues[':notRun'];
          }
          if (ok && ConditionExpression?.includes('#version = :expectedVersion')) {
            ok = ok && existing!.version === ExpressionAttributeValues[':expectedVersion'];
          }
          if (ok && ConditionExpression?.includes('activeMemberCount < :limit')) {
            ok =
              ok &&
              (existing!.activeMemberCount === undefined ||
                (existing!.activeMemberCount as number) < ExpressionAttributeValues[':limit']);
          }
          if (!ok) {
            reasons.push({ Code: 'ConditionalCheckFailed' });
            failed = true;
          } else {
            reasons.push({ Code: 'None' });
          }
        } else if (tx.Put) {
          const { Item, ConditionExpression } = tx.Put;
          const existing = this.get(Item.PK, Item.SK);
          if (ConditionExpression === 'attribute_not_exists(PK)' && existing) {
            reasons.push({ Code: 'ConditionalCheckFailed' });
            failed = true;
          } else {
            reasons.push({ Code: 'None' });
          }
        } else {
          reasons.push({ Code: 'None' });
        }
      }

      if (failed) {
        const err = new Error('Transaction cancelled') as Error & {
          name: string;
          CancellationReasons: { Code: string }[];
        };
        err.name = 'TransactionCanceledException';
        err.CancellationReasons = reasons;
        throw err;
      }

      // Commit all writes
      for (const tx of transactItems) {
        if (tx.Update) {
          const { Key, ExpressionAttributeValues } = tx.Update;
          const existing = this.get(Key.PK, Key.SK)!;
          this.put({
            ...existing,
            activeMemberCount: ExpressionAttributeValues[':nextCount'],
            version: ExpressionAttributeValues[':nextVersion'],
          });
        } else if (tx.Put) {
          this.put(tx.Put.Item);
        }
      }
      return {};
    }

    throw new Error(`Unsupported command in mock: ${cmd.__type}`);
  }
}

function makeJoinEvent(userId: string, name: string, inviteCode: string) {
  return {
    routeKey: 'POST /events/join',
    requestContext: {
      http: { method: 'POST' },
      authorizer: {
        jwt: {
          claims: { sub: userId, email: `${userId}@example.com`, name },
        },
      },
    },
    headers: {},
    body: JSON.stringify({ inviteCode }),
  };
}

describe('Backend POST /events/join security & concurrency', () => {
  let db: InMemoryDynamoClient;
  let handler: ReturnType<typeof createHandler>;

  beforeEach(() => {
    db = new InMemoryDynamoClient();
    handler = createHandler(db);

    // Seed an open event with limit=2 (1 host already joined)
    db.put({
      PK: 'EVENT#ev-1',
      SK: 'META',
      GSI1PK: 'INVITE#GIFT-ABC123',
      GSI1SK: 'EVENT#ev-1',
      id: 'ev-1',
      name: 'Winter Circle',
      inviteCode: 'GIFT-ABC123',
      organizerId: 'host-1',
      matchingStatus: 'not-run',
      participantLimit: 2,
      activeMemberCount: 1,
      version: 1,
    });
    db.put({
      PK: 'EVENT#ev-1',
      SK: 'MEMBER#host-1',
      GSI1PK: 'USER#host-1',
      GSI1SK: 'EVENT#ev-1',
      userId: 'host-1',
      name: 'Alice Host',
      email: 'host-1@example.com',
      role: 'host',
      status: 'joined',
    });
  });

  it('allows valid invitation-code join and atomically increments activeMemberCount & version', async () => {
    const res = await handler(makeJoinEvent('u2', 'Bob', '  gift-abc123  '));
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body).toEqual({
      eventId: 'ev-1',
      name: 'Winter Circle',
      inviteCode: 'GIFT-ABC123',
    });
    expect(db.get('EVENT#ev-1', 'MEMBER#u2')?.status).toBe('joined');
    expect(db.get('EVENT#ev-1', 'META')?.activeMemberCount).toBe(2);
    expect(db.get('EVENT#ev-1', 'META')?.version).toBe(2);
  });

  it('rejects invalid invitation code with 404', async () => {
    const res = await handler(makeJoinEvent('u2', 'Bob', 'BAD-999'));
    expect(res.statusCode).toBe(404);
  });

  it('rejects duplicate active membership with 409', async () => {
    const res = await handler(makeJoinEvent('host-1', 'Alice', 'GIFT-ABC123'));
    expect(res.statusCode).toBe(409);
    expect(JSON.parse(res.body).error).toMatch(/already an active member/i);
  });

  it('rejects previously withdrawn participant attempting to rejoin with 409', async () => {
    db.put({
      PK: 'EVENT#ev-1',
      SK: 'MEMBER#u3',
      userId: 'u3',
      name: 'Clara',
      email: 'u3@example.com',
      role: 'member',
      status: 'withdrawn',
    });
    const res = await handler(makeJoinEvent('u3', 'Clara', 'GIFT-ABC123'));
    expect(res.statusCode).toBe(409);
    expect(JSON.parse(res.body).error).toMatch(/withdrew/i);
  });

  it('rejects joining an already-matched event with 409', async () => {
    db.put({
      ...db.get('EVENT#ev-1', 'META')!,
      matchingStatus: 'matched',
    });
    const res = await handler(makeJoinEvent('u2', 'Bob', 'GIFT-ABC123'));
    expect(res.statusCode).toBe(409);
    expect(JSON.parse(res.body).error).toMatch(/sealed/i);
  });

  it('rejects joining when participant limit is reached with 409', async () => {
    db.put({
      ...db.get('EVENT#ev-1', 'META')!,
      activeMemberCount: 2,
      participantLimit: 2,
    });
    const res = await handler(makeJoinEvent('u2', 'Bob', 'GIFT-ABC123'));
    expect(res.statusCode).toBe(409);
    expect(JSON.parse(res.body).error).toMatch(/limit/i);
  });

  it('handles concurrent joins racing for the last slot atomically (1 succeeds, 1 gets 409)', async () => {
    const [r1, r2] = await Promise.all([
      handler(makeJoinEvent('u2', 'Bob', 'GIFT-ABC123')),
      handler(makeJoinEvent('u3', 'Cara', 'GIFT-ABC123')),
    ]);
    const codes = [r1.statusCode, r2.statusCode].sort();
    expect(codes).toEqual([200, 409]);
    expect(db.get('EVENT#ev-1', 'META')?.activeMemberCount).toBe(2);
    const activeMembers = Array.from(db.items.values()).filter(
      (i) => i.SK.startsWith('MEMBER#') && i.status !== 'withdrawn'
    );
    expect(activeMembers).toHaveLength(2);
  });
});
