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
  createEvent: vi.fn(),
  joinEvent: vi.fn(),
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

const sampleDetail = (id: string, organizerId: string, name: string, inviteCode: string) => ({
  event: {
    id,
    name,
    description: 'Cloud event description',
    eventDate: '2026-12-23',
    exchangeDate: '2026-12-24',
    budgetMin: 25,
    budgetMax: 50,
    currency: 'USD',
    deliveryMode: 'in-person',
    participantLimit: 10,
    activeMemberCount: 2,
    inviteCode,
    organizerId,
    matchingStatus: 'not-run',
    version: 1,
  },
  participants: [
    { id: organizerId, name: 'Alice Host', role: 'host' as const, status: 'joined' },
    { id: 'sub-guest', name: 'Bob Guest', role: 'member' as const, status: 'joined' },
  ],
  exclusions: [],
  auditLog: [],
});

describe('Phase 3 Step 2 — Cloud Event Integration', () => {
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
    mockApi.listEvents.mockReset();
    mockApi.getEvent.mockReset();
    mockApi.createEvent.mockReset();
    mockApi.joinEvent.mockReset();
    mockCognito.cognitoRestoreSession.mockReset().mockResolvedValue({
      id: 'sub-host',
      email: 'alice@example.com',
      name: 'Alice Host',
    });
  });

  it('loads events from GET /events + GET /events/{eventId}, maps participants/initials, and uses organizerId for host detection', async () => {
    mockApi.listEvents.mockResolvedValueOnce({
      events: [
        { eventId: 'ev-cloud-1', role: 'host', status: 'joined' },
        { eventId: 'ev-cloud-2', role: 'member', status: 'joined' },
      ],
    });
    mockApi.getEvent
      .mockResolvedValueOnce(sampleDetail('ev-cloud-1', 'sub-host', 'Hosted Circle', 'GIFT-111AAA'))
      .mockResolvedValueOnce(sampleDetail('ev-cloud-2', 'other-host', 'Joined Circle', 'GIFT-222BBB'));

    const { result } = renderHook(() => useDemoStore(), { wrapper });

    await waitFor(() => {
      expect(result.current.events).toHaveLength(2);
    });

    const hosted = result.current.events.find((e) => e.id === 'ev-cloud-1')!;
    const joined = result.current.events.find((e) => e.id === 'ev-cloud-2')!;
    expect(hosted.participants.map((p) => p.initials)).toEqual(['AH', 'BG']);
    expect(result.current.isHostOfEvent(hosted)).toBe(true);
    expect(result.current.getMyRoleInEvent(hosted)).toBe('host');
    expect(result.current.isHostOfEvent(joined)).toBe(false);
    // Cloud events must NOT be written into localStorage
    const stored = window.localStorage.getItem('giftora_workspace_v2') ?? '';
    expect(stored).not.toContain('GIFT-111AAA');
  });

  it('creates a cloud event via POST /events and loads full details', async () => {
    mockApi.listEvents.mockResolvedValueOnce({ events: [] });
    mockApi.createEvent.mockResolvedValueOnce({
      id: 'ev-new-9',
      inviteCode: 'GIFT-NEW999',
      version: 1,
      matchingStatus: 'not-run',
    });
    mockApi.getEvent.mockResolvedValueOnce(
      sampleDetail('ev-new-9', 'sub-host', 'Lantern Night', 'GIFT-NEW999')
    );

    const { result } = renderHook(() => useDemoStore(), { wrapper });
    await waitFor(() => expect(result.current.user.id).toBe('sub-host'));

    let createRes: Awaited<ReturnType<typeof result.current.createCloudEvent>> | undefined;
    await act(async () => {
      createRes = await result.current.createCloudEvent({
        name: 'Lantern Night',
        description: 'Holiday exchange',
        eventDate: '2026-12-23',
        exchangeDate: '2026-12-24',
        budgetMin: 25,
        budgetMax: 50,
        currency: 'USD',
        deliveryMode: 'in-person',
        participantLimit: 10,
        exchangePreferences: 'Wrapped',
        exclusionRules: 'None',
      });
    });

    expect(createRes?.ok).toBe(true);
    expect(mockApi.createEvent).toHaveBeenCalledTimes(1);
    expect(mockApi.getEvent).toHaveBeenCalledWith('ev-new-9');
    expect(result.current.events[0]?.inviteCode).toBe('GIFT-NEW999');
  });

  it('joins a cloud event via POST /events/join and surfaces 409/404 errors clearly', async () => {
    mockApi.listEvents.mockResolvedValueOnce({ events: [] });
    mockApi.joinEvent.mockResolvedValueOnce({
      eventId: 'ev-join-1',
      name: 'Hearth Circle',
      inviteCode: 'GIFT-ABC123',
    });
    mockApi.getEvent.mockResolvedValueOnce(
      sampleDetail('ev-join-1', 'other-host', 'Hearth Circle', 'GIFT-ABC123')
    );

    const { result } = renderHook(() => useDemoStore(), { wrapper });
    await waitFor(() => expect(result.current.user.id).toBe('sub-host'));

    let joinOk: Awaited<ReturnType<typeof result.current.joinCloudEventByCode>> | undefined;
    await act(async () => {
      joinOk = await result.current.joinCloudEventByCode('  gift-abc123 ');
    });
    expect(joinOk?.ok).toBe(true);
    expect(mockApi.joinEvent).toHaveBeenCalledWith('GIFT-ABC123');
    expect(result.current.events.some((e) => e.id === 'ev-join-1')).toBe(true);

    // Simulate duplicate/full event 409
    mockApi.joinEvent.mockRejectedValueOnce(new Error('This event has reached its participant limit (10).'));
    let joinFull: Awaited<ReturnType<typeof result.current.joinCloudEventByCode>> | undefined;
    await act(async () => {
      joinFull = await result.current.joinCloudEventByCode('GIFT-FULL99');
    });
    expect(joinFull?.ok).toBe(false);
    if (joinFull && !joinFull.ok) {
      expect(joinFull.error).toMatch(/limit/i);
    }
  });

  it('surfaces API errors in cloudError without falling back to local demo events', async () => {
    mockApi.listEvents.mockRejectedValue(new Error('Network unavailable'));

    const { result } = renderHook(() => useDemoStore(), { wrapper });

    await waitFor(() => {
      expect(result.current.cloudError).toMatch(/network unavailable/i);
    });
    expect(result.current.events).toHaveLength(0);
  });
});
