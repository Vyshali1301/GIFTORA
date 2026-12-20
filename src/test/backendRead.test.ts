import { beforeEach, describe, expect, it, vi } from 'vitest';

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
    const kind = cmd?.__type || (inp.Item ? 'Put' : inp.Key ? 'Get' : 'Unknown');
    if (kind === 'Get') {
      return { Item: this.get(inp.Key.PK, inp.Key.SK) };
    }
    if (kind === 'Put') {
      this.put(inp.Item);
      return {};
    }
    throw new Error(`Unexpected command: ${kind}`);
  }
}

function makeEvent(
  routeKey: string,
  eventId: string,
  sub: string | null,
  extra: Record<string, unknown> = {}
) {
  return {
    routeKey,
    pathParameters: { eventId },
    headers: {},
    requestContext: {
      http: {
        method: routeKey.split(' ')[0],
      },
      authorizer: sub
        ? {
            jwt: {
              claims: {
                sub,
                email: `${sub}@example.com`,
                name: sub,
              },
            },
          }
        : undefined,
    },
    ...extra,
  };
}

describe('Backend Read Endpoints — GET preferences & wishlist', () => {
  let ddb: InMemoryDynamoClient;
  let handler: (event: Record<string, unknown>) => Promise<{
    statusCode: number;
    headers: Record<string, string>;
    body: string;
  }>;

  beforeEach(() => {
    ddb = new InMemoryDynamoClient();
    handler = createHandler(ddb);

    ddb.put({
      PK: 'EVENT#ev-1',
      SK: 'MEMBER#user-a',
      userId: 'user-a',
      name: 'Alice',
      role: 'host',
      status: 'joined',
    });
    ddb.put({
      PK: 'EVENT#ev-1',
      SK: 'MEMBER#user-b',
      userId: 'user-b',
      name: 'Bob',
      role: 'member',
      status: 'joined',
    });
    ddb.put({
      PK: 'EVENT#ev-1',
      SK: 'MEMBER#user-out',
      userId: 'user-out',
      name: 'Out',
      role: 'member',
      status: 'withdrawn',
    });
  });

  it('retrieves caller preferences without exposing DynamoDB keys or ownerId', async () => {
    ddb.put({
      PK: 'EVENT#ev-1',
      SK: 'PREFS#user-a',
      ownerId: 'user-a',
      preferences: { favoriteCategories: ['Cozy Home'], likes: 'Candles' },
      updatedAt: '2026-12-20T09:00:00.000Z',
    });

    const res = await handler(makeEvent('GET /events/{eventId}/me/preferences', 'ev-1', 'user-a'));
    const body = JSON.parse(res.body);

    expect(res.statusCode).toBe(200);
    expect(body).toEqual({
      preferences: { favoriteCategories: ['Cozy Home'], likes: 'Candles' },
      updatedAt: '2026-12-20T09:00:00.000Z',
    });
    expect(body).not.toHaveProperty('PK');
    expect(body).not.toHaveProperty('SK');
    expect(body).not.toHaveProperty('ownerId');
    expect(res.headers['Access-Control-Allow-Origin']).toBe('https://giftoraa.amplify.app');
  });

  it('retrieves caller wishlist without exposing DynamoDB keys or ownerId', async () => {
    ddb.put({
      PK: 'EVENT#ev-1',
      SK: 'WISHLIST#user-a',
      ownerId: 'user-a',
      items: [{ id: 'w-1', title: 'Wool Blanket', category: 'Cozy Home', priceEstimate: '$45', priority: 'high', note: '' }],
      updatedAt: '2026-12-20T09:05:00.000Z',
    });

    const res = await handler(makeEvent('GET /events/{eventId}/me/wishlist', 'ev-1', 'user-a'));
    const body = JSON.parse(res.body);

    expect(res.statusCode).toBe(200);
    expect(body.items).toHaveLength(1);
    expect(body.items[0].title).toBe('Wool Blanket');
    expect(body.updatedAt).toBe('2026-12-20T09:05:00.000Z');
    expect(body).not.toHaveProperty('PK');
    expect(body).not.toHaveProperty('SK');
    expect(body).not.toHaveProperty('ownerId');
  });

  it('returns consistent empty defaults when no preferences or wishlist record exists', async () => {
    const prefRes = await handler(makeEvent('GET /events/{eventId}/me/preferences', 'ev-1', 'user-a'));
    expect(prefRes.statusCode).toBe(200);
    expect(JSON.parse(prefRes.body)).toEqual({ preferences: null, updatedAt: null });

    const wishRes = await handler(makeEvent('GET /events/{eventId}/me/wishlist', 'ev-1', 'user-a'));
    expect(wishRes.statusCode).toBe(200);
    expect(JSON.parse(wishRes.body)).toEqual({ items: [], updatedAt: null });
  });

  it('rejects unauthenticated, non-member, and withdrawn participants', async () => {
    const noAuthPref = await handler(makeEvent('GET /events/{eventId}/me/preferences', 'ev-1', null));
    expect(noAuthPref.statusCode).toBe(401);

    const noAuthWish = await handler(makeEvent('GET /events/{eventId}/me/wishlist', 'ev-1', null));
    expect(noAuthWish.statusCode).toBe(401);

    const nonMemberPref = await handler(makeEvent('GET /events/{eventId}/me/preferences', 'ev-1', 'outsider'));
    expect(nonMemberPref.statusCode).toBe(403);

    const nonMemberWish = await handler(makeEvent('GET /events/{eventId}/me/wishlist', 'ev-1', 'outsider'));
    expect(nonMemberWish.statusCode).toBe(403);

    const withdrawnPref = await handler(makeEvent('GET /events/{eventId}/me/preferences', 'ev-1', 'user-out'));
    expect(withdrawnPref.statusCode).toBe(403);

    const withdrawnWish = await handler(makeEvent('GET /events/{eventId}/me/wishlist', 'ev-1', 'user-out'));
    expect(withdrawnWish.statusCode).toBe(403);
  });

  it('isolates data so one participant cannot retrieve another participant records', async () => {
    ddb.put({
      PK: 'EVENT#ev-1',
      SK: 'PREFS#user-b',
      ownerId: 'user-b',
      preferences: { likes: 'Secret Bob Preference' },
      updatedAt: '2026-12-20T09:10:00.000Z',
    });
    ddb.put({
      PK: 'EVENT#ev-1',
      SK: 'WISHLIST#user-b',
      ownerId: 'user-b',
      items: [{ id: 'w-b', title: 'Secret Bob Gift' }],
      updatedAt: '2026-12-20T09:10:00.000Z',
    });

    const prefRes = await handler(
      makeEvent('GET /events/{eventId}/me/preferences', 'ev-1', 'user-a', {
        queryStringParameters: { userId: 'user-b' },
      })
    );
    expect(prefRes.statusCode).toBe(200);
    expect(JSON.parse(prefRes.body)).toEqual({ preferences: null, updatedAt: null });

    const wishRes = await handler(
      makeEvent('GET /events/{eventId}/me/wishlist', 'ev-1', 'user-a', {
        queryStringParameters: { userId: 'user-b' },
      })
    );
    expect(wishRes.statusCode).toBe(200);
    expect(JSON.parse(wishRes.body)).toEqual({ items: [], updatedAt: null });
  });
});
