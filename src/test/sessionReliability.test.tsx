import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';

const mockAwsConfig = vi.hoisted(() => ({
  configured: false,
  config: {
    region: 'us-east-1',
    userPoolId: 'us-east-1_TESTPOOL',
    userPoolClientId: 'testclientid123',
    apiBaseUrl: 'https://api.example.com',
  },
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

import { DemoStoreProvider, useDemoStore } from '../context/DemoStoreContext';
import {
  getStoredIdToken,
  giftoraCloudApi,
  registerSessionExpiredHandler,
  registerTokenRefresher,
  setStoredIdToken,
} from '../services/giftoraApi';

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

describe('Phase 3 Step 1 — Cognito Session Reliability & 401 Refresh', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'localStorage', {
      value: createMemoryStorage(),
      configurable: true,
    });
    Object.defineProperty(window, 'sessionStorage', {
      value: createMemoryStorage(),
      configurable: true,
    });
    mockAwsConfig.configured = false;
    mockCognito.cognitoRestoreSession.mockReset();
    mockCognito.cognitoSignOut.mockReset().mockResolvedValue(undefined);
    mockCognito.cognitoRefreshIdToken.mockReset();
    registerTokenRefresher(null);
    registerSessionExpiredHandler(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('refreshes token once on HTTP 401 and retries original request with new Bearer token', async () => {
    mockAwsConfig.configured = true;
    setStoredIdToken('expired-id-token');

    const refresher = vi.fn().mockResolvedValue('fresh-id-token');
    registerTokenRefresher(refresher);

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ events: [{ eventId: 'ev-1', role: 'host', status: 'joined' }] }), {
          status: 200,
        })
      );

    const res = await giftoraCloudApi.listEvents();
    expect(res.events).toHaveLength(1);
    expect(refresher).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(getStoredIdToken()).toBe('fresh-id-token');
    const secondHeaders = fetchMock.mock.calls[1][1]?.headers as Record<string, string>;
    expect(secondHeaders.Authorization).toBe('Bearer fresh-id-token');
  });

  it('clears token and triggers session-expired handler when refresh fails after 401', async () => {
    mockAwsConfig.configured = true;
    setStoredIdToken('expired-id-token');

    const refresher = vi.fn().mockResolvedValue(null);
    const onExpired = vi.fn();
    registerTokenRefresher(refresher);
    registerSessionExpiredHandler(onExpired);

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 })
      );

    await expect(giftoraCloudApi.listEvents()).rejects.toThrow(/session has expired/i);
    expect(refresher).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getStoredIdToken()).toBeNull();
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it('retries only once when the retried request still returns 401 (no infinite loop)', async () => {
    mockAwsConfig.configured = true;
    setStoredIdToken('old-token');

    const refresher = vi.fn().mockResolvedValue('still-bad-token');
    const onExpired = vi.fn();
    registerTokenRefresher(refresher);
    registerSessionExpiredHandler(onExpired);

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 })
      );

    await expect(giftoraCloudApi.listEvents()).rejects.toThrow(/session has expired/i);
    expect(refresher).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(getStoredIdToken()).toBeNull();
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it('restores valid Cognito session on app load in cloud mode', async () => {
    mockAwsConfig.configured = true;
    mockCognito.cognitoRestoreSession.mockResolvedValueOnce({
      id: 'sub-cloud-1',
      email: 'cloud.user@example.com',
      name: 'Cloud User',
    });

    const { result } = renderHook(() => useDemoStore(), { wrapper });

    await waitFor(() => {
      expect(result.current.user.email).toBe('cloud.user@example.com');
    });
    expect(result.current.isSignedInDemo).toBe(true);
    expect(result.current.user.id).toBe('sub-cloud-1');
    expect(mockCognito.cognitoRestoreSession).toHaveBeenCalledTimes(1);
  });

  it('clears token and marks user signed out when Cognito session restoration returns null', async () => {
    mockAwsConfig.configured = true;
    setStoredIdToken('stale-token');
    mockCognito.cognitoRestoreSession.mockResolvedValueOnce(null);

    const { result } = renderHook(() => useDemoStore(), { wrapper });

    await waitFor(() => {
      expect(result.current.isSignedInDemo).toBe(false);
    });
    expect(getStoredIdToken()).toBeNull();
  });

  it('calls cognitoSignOut and clears stored token on logout in cloud mode', async () => {
    mockAwsConfig.configured = true;
    setStoredIdToken('active-token');
    mockCognito.cognitoRestoreSession.mockResolvedValueOnce({
      id: 'sub-1',
      email: 'user@example.com',
      name: 'User',
    });

    const { result } = renderHook(() => useDemoStore(), { wrapper });
    await waitFor(() => expect(result.current.user.email).toBe('user@example.com'));

    act(() => {
      result.current.signOutDemo();
    });

    expect(mockCognito.cognitoSignOut).toHaveBeenCalledTimes(1);
    expect(getStoredIdToken()).toBeNull();
    expect(result.current.isSignedInDemo).toBe(false);
  });

  it('preserves local demo login and logout when AWS backend is unconfigured', () => {
    mockAwsConfig.configured = false;
    const { result } = renderHook(() => useDemoStore(), { wrapper });

    act(() => {
      const reg = result.current.registerAccount('Local Friend', 'local@example.com', 'LocalPass1');
      expect(reg.ok).toBe(true);
    });
    expect(result.current.isSignedInDemo).toBe(true);
    expect(result.current.user.email).toBe('local@example.com');

    act(() => {
      result.current.signOutDemo();
    });
    expect(mockCognito.cognitoSignOut).not.toHaveBeenCalled();
    expect(result.current.isSignedInDemo).toBe(false);
  });
});
