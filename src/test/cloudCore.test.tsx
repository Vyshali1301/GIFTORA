import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';

const mockAwsConfig = vi.hoisted(() => ({
  configured: true,
  config: {
    region: 'us-east-1',
    userPoolId: 'us-east-1_TESTPOOL',
    userPoolClientId: 'testclientid123',
    apiBaseUrl: 'https://api.example.com',
  },
}));

const mockApi = vi.hoisted(() => ({
  listEvents: vi.fn(),
  getEvent: vi.fn(),
  addExclusion: vi.fn(),
  runMatching: vi.fn(),
  getMyAssignment: vi.fn(),
  withdrawParticipant: vi.fn(),
  getMyNotifications: vi.fn(),
}));

const mockCognito = vi.hoisted(() => ({
  cognitoRestoreSession: vi.fn(),
  cognitoSignOut: vi.fn(),
  cognitoRefreshIdToken: vi.fn(),
}));

vi.mock('../services/awsConfig', () => ({
  isAwsBackendConfigured: () => mockAwsConfig.configured,
  getAwsConfig: () => (mockAwsConfig.configured ? mockAwsConfig.config : null),
}));

vi.mock('../services/cognitoAuth', () => ({
  cognitoRestoreSession: mockCognito.cognitoRestoreSession,
  cognitoSignOut: mockCognito.cognitoSignOut,
  cognitoRefreshIdToken: mockCognito.cognitoRefreshIdToken,
}));

vi.mock('../services/giftoraApi', () => ({
  giftoraCloudApi: mockApi,
  registerSessionExpiredHandler: vi.fn(),
  registerTokenRefresher: vi.fn(),
  setStoredIdToken: vi.fn(),
  getStoredIdToken: vi.fn(() => 'mock-id-token'),
}));

import { DemoStoreProvider, useDemoStore } from '../context/DemoStoreContext';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
  };
}

const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <DemoStoreProvider>{children}</DemoStoreProvider>
);

function makeEventDetail(overrides: Record<string, unknown> = {}) {
  return {
    event: {
      id: 'ev-core-1',
      name: 'Winter Core Circle',
      description: 'Cloud event',
      eventDate: '2026-12-23',
      exchangeDate: '2026-12-24',
      budgetMin: 25,
      budgetMax: 50,
      currency: 'USD',
      deliveryMode: 'in-person',
      participantLimit: 10,
      activeMemberCount: 3,
      inviteCode: 'GIFT-CORE01',
      organizerId: 'sub-host',
      matchingStatus: 'not-run',
      version: 2,
      ...overrides,
    },
    participants: [
      { id: 'sub-host', name: 'Alice Host', role: 'host' as const, status: 'joined' },
      { id: 'sub-b', name: 'Bob Member', role: 'member' as const, status: 'joined' },
      { id: 'sub-c', name: 'Cara Member', role: 'member' as const, status: 'joined' },
    ],
    exclusions: [],
    auditLog: [],
  };
}

describe('Phase 3 Step 3 — Secret Santa Core Cloud Integration', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'localStorage', {
      value: createMemoryStorage(),
      configurable: true,
    });
    Object.defineProperty(window, 'sessionStorage', {
      value: createMemoryStorage(),
      configurable: true,
    });
    mockAwsConfig.configured = true;
    Object.values(mockApi).forEach((fn) => fn.mockReset());
    mockCognito.cognitoRestoreSession.mockReset().mockResolvedValue({
      id: 'sub-host',
      email: 'alice@example.com',
      name: 'Alice Host',
    });
    mockApi.listEvents.mockResolvedValue({
      events: [{ eventId: 'ev-core-1', role: 'host', status: 'joined' }],
    });
    mockApi.getEvent.mockResolvedValue(makeEventDetail());
  });

  it('adds an exclusion via POST /events/{eventId}/exclusions and refreshes event state', async () => {
    mockApi.addExclusion.mockResolvedValueOnce({ id: 'ex-1' });
    mockApi.getEvent
      .mockResolvedValueOnce(makeEventDetail())
      .mockResolvedValueOnce({
        ...makeEventDetail(),
        exclusions: [
          { id: 'ex-1', giverId: 'sub-host', receiverId: 'sub-b', bidirectional: true },
        ],
      });

    const { result } = renderHook(() => useDemoStore(), { wrapper });
    await waitFor(() => expect(result.current.events).toHaveLength(1));

    let res: Awaited<ReturnType<typeof result.current.addCloudExclusion>> | undefined;
    await act(async () => {
      res = await result.current.addCloudExclusion('ev-core-1', 'sub-host', 'sub-b', true);
    });

    expect(res?.ok).toBe(true);
    expect(mockApi.addExclusion).toHaveBeenCalledWith('ev-core-1', {
      giverId: 'sub-host',
      receiverId: 'sub-b',
      bidirectional: true,
    });
  });

  it('runs matching via POST /events/{eventId}/match and refreshes without exposing assignments', async () => {
    mockApi.runMatching.mockResolvedValueOnce({
      ok: true,
      matchingStatus: 'matched',
      matchedAt: '2026-12-20T10:00:00Z',
      activeCount: 3,
      version: 3,
    });
    mockApi.getEvent
      .mockResolvedValueOnce(makeEventDetail())
      .mockResolvedValueOnce(makeEventDetail({ matchingStatus: 'matched', version: 3 }));

    const { result } = renderHook(() => useDemoStore(), { wrapper });
    await waitFor(() => expect(result.current.events).toHaveLength(1));

    let matchRes: Awaited<ReturnType<typeof result.current.runCloudMatching>> | undefined;
    await act(async () => {
      matchRes = await result.current.runCloudMatching('ev-core-1');
    });

    expect(matchRes?.ok).toBe(true);
    expect(mockApi.runMatching).toHaveBeenCalledWith('ev-core-1');
    const stored = window.localStorage.getItem('giftora_workspace_v2') ?? '';
    expect(stored).not.toContain('sub-b');
  });

  it('fetches caller assignment lazily via GET /events/{eventId}/me/assignment without saving to localStorage', async () => {
    mockApi.getMyAssignment.mockResolvedValueOnce({
      recipient: {
        id: 'sub-b',
        name: 'Bob Member',
        preferences: null,
        wishlist: [
          {
            id: 'w-1',
            title: 'Ceramic Mug',
            category: 'Cozy Home',
            priceEstimate: '$25',
            priority: 'high',
            note: 'Warm ivory',
          },
        ],
      },
      revealedAt: '2026-12-20T10:05:00Z',
    });

    const { result } = renderHook(() => useDemoStore(), { wrapper });
    await waitFor(() => expect(result.current.events).toHaveLength(1));
    // Must NOT pre-fetch assignments on mount!
    expect(mockApi.getMyAssignment).not.toHaveBeenCalled();

    let revealRes: Awaited<ReturnType<typeof result.current.fetchCloudAssignment>> | undefined;
    await act(async () => {
      revealRes = await result.current.fetchCloudAssignment('ev-core-1');
    });

    expect(revealRes?.ok).toBe(true);
    if (revealRes && revealRes.ok) {
      expect(revealRes.recipient.name).toBe('Bob Member');
      expect(revealRes.recipient.initials).toBe('BM');
      expect(revealRes.recipient.wishlistPreview).toHaveLength(1);
    }
    const stored = window.localStorage.getItem('giftora_workspace_v2') ?? '';
    expect(stored).not.toContain('Ceramic Mug');
  });

  it('withdraws participant with expectedVersion + idempotencyKey and flags organizer action when required', async () => {
    mockApi.withdrawParticipant.mockResolvedValueOnce({
      ok: true,
      scenario: 'after-matching-partial-reveal',
      strategy: 'minimal-splice',
      affectedParticipantCount: 1,
      preservedRevealCount: 2,
      newVersion: 3,
    });

    const { result } = renderHook(() => useDemoStore(), { wrapper });
    await waitFor(() => expect(result.current.events).toHaveLength(1));

    let wdRes: Awaited<ReturnType<typeof result.current.withdrawCloudParticipant>> | undefined;
    await act(async () => {
      wdRes = await result.current.withdrawCloudParticipant(
        'ev-core-1',
        'sub-c',
        'preserve-revealed',
        'idem-test-1'
      );
    });

    expect(wdRes?.ok).toBe(true);
    expect(mockApi.withdrawParticipant).toHaveBeenCalledWith('ev-core-1', {
      participantId: 'sub-c',
      expectedVersion: 2,
      idempotencyKey: 'idem-test-1',
      policy: 'preserve-revealed',
    });

    // Simulate impossible preservation requiring organizer authorization
    mockApi.withdrawParticipant.mockRejectedValueOnce(
      new Error('Preserving all revealed assignments is mathematically impossible. Organizer authorization is required for a controlled rematch.')
    );
    let failRes: Awaited<ReturnType<typeof result.current.withdrawCloudParticipant>> | undefined;
    await act(async () => {
      failRes = await result.current.withdrawCloudParticipant('ev-core-1', 'sub-b');
    });
    expect(failRes?.ok).toBe(false);
    if (failRes && !failRes.ok) {
      expect(failRes.requiresOrganizerAction).toBe(true);
    }
  });

  it('loads caller notifications via GET /events/{eventId}/me/notifications', async () => {
    mockApi.getMyNotifications.mockResolvedValueOnce({
      notifications: [
        {
          recipientId: 'sub-host',
          title: 'Assignment Updated',
          message: 'Please check your reveal card.',
          createdAt: '2026-12-20T10:10:00Z',
          read: false,
        },
      ],
    });

    const { result } = renderHook(() => useDemoStore(), { wrapper });
    await waitFor(() => expect(result.current.events).toHaveLength(1));

    let notifs: Awaited<ReturnType<typeof result.current.fetchCloudNotifications>> = [];
    await act(async () => {
      notifs = await result.current.fetchCloudNotifications('ev-core-1');
    });

    expect(notifs).toHaveLength(1);
    expect(notifs[0].title).toBe('Assignment Updated');
    expect(mockApi.getMyNotifications).toHaveBeenCalledWith('ev-core-1');
  });
});
