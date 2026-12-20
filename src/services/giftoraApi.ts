import { getAwsConfig } from './awsConfig';
import type { GiftEvent, GiftPreferences, WishlistItem, WithdrawalPolicy } from '../types/giftora';

const TOKEN_STORAGE_KEY = 'giftora_cognito_id_token';

type TokenRefresher = () => Promise<string | null>;
type SessionExpiredHandler = () => void;

let customTokenRefresher: TokenRefresher | null = null;
let sessionExpiredHandler: SessionExpiredHandler | null = null;

/** Allows tests or app bootstrap to provide a custom token refresh function. */
export function registerTokenRefresher(fn: TokenRefresher | null): void {
  customTokenRefresher = fn;
}

/** Registers a callback invoked when a 401 token refresh fails. */
export function registerSessionExpiredHandler(fn: SessionExpiredHandler | null): void {
  sessionExpiredHandler = fn;
}

async function defaultRefreshIdToken(): Promise<string | null> {
  if (customTokenRefresher) {
    return customTokenRefresher();
  }
  const mod = await import('./cognitoAuth');
  return mod.cognitoRefreshIdToken();
}

export function getStoredIdToken(): string | null {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredIdToken(token: string | null): void {
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage unavailability
  }
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  allowRetry = true
): Promise<T> {
  const cfg = getAwsConfig();
  if (!cfg) {
    throw new Error('AWS backend is not configured in this deployment.');
  }

  const token = getStoredIdToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${cfg.apiBaseUrl}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    if (allowRetry) {
      let refreshedToken: string | null = null;
      try {
        refreshedToken = await defaultRefreshIdToken();
      } catch {
        refreshedToken = null;
      }

      if (refreshedToken) {
        setStoredIdToken(refreshedToken);
        return apiRequest<T>(path, options, false);
      }
    }

    setStoredIdToken(null);
    sessionExpiredHandler?.();
    throw new Error('Your session has expired. Please sign in again.');
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.error || `API request failed (${response.status})`);
  }

  return payload as T;
}

export const giftoraCloudApi = {
  health: () => apiRequest<{ ok: boolean; service: string }>('/health'),

  listEvents: () =>
    apiRequest<{ events: Array<{ eventId: string; role: string; status: string }> }>('/events'),

  getEvent: (eventId: string) =>
    apiRequest<{
      event: Record<string, unknown>;
      participants: Array<{ id: string; name: string; role: 'host' | 'member'; status: string }>;
      exclusions: Array<{ id: string; giverId: string; receiverId: string; bidirectional: boolean }>;
      auditLog: Array<Record<string, unknown>>;
    }>(`/events/${encodeURIComponent(eventId)}`),

  addExclusion: (
    eventId: string,
    rule: { giverId: string; receiverId: string; bidirectional: boolean }
  ) =>
    apiRequest<{ id: string }>(`/events/${encodeURIComponent(eventId)}/exclusions`, {
      method: 'POST',
      body: JSON.stringify(rule),
    }),

  getMyNotifications: (eventId: string) =>
    apiRequest<{
      notifications: Array<{
        recipientId: string;
        title: string;
        message: string;
        createdAt: string;
        read: boolean;
      }>;
    }>(`/events/${encodeURIComponent(eventId)}/me/notifications`),

  createEvent: (event: Partial<GiftEvent>) =>
    apiRequest<{ id: string; inviteCode: string; version: number; matchingStatus: string }>(
      '/events',
      { method: 'POST', body: JSON.stringify(event) }
    ),

  joinEvent: (inviteCode: string) =>
    apiRequest<{ eventId: string; name: string; inviteCode: string }>('/events/join', {
      method: 'POST',
      body: JSON.stringify({ inviteCode }),
    }),

  getMyPreferences: (eventId: string) =>
    apiRequest<{ preferences: GiftPreferences | null; updatedAt: string | null }>(
      `/events/${encodeURIComponent(eventId)}/me/preferences`
    ),

  saveMyPreferences: (eventId: string, preferences: GiftPreferences) =>
    apiRequest<{ ok: boolean }>(`/events/${encodeURIComponent(eventId)}/me/preferences`, {
      method: 'PUT',
      body: JSON.stringify({ preferences }),
    }),

  getMyWishlist: (eventId: string) =>
    apiRequest<{ items: WishlistItem[]; updatedAt: string | null }>(
      `/events/${encodeURIComponent(eventId)}/me/wishlist`
    ),

  saveMyWishlist: (eventId: string, items: WishlistItem[]) =>
    apiRequest<{ ok: boolean }>(`/events/${encodeURIComponent(eventId)}/me/wishlist`, {
      method: 'PUT',
      body: JSON.stringify({ items }),
    }),

  runMatching: (eventId: string) =>
    apiRequest<{ ok: boolean; matchingStatus: string; matchedAt: string; version: number }>(
      `/events/${encodeURIComponent(eventId)}/match`,
      { method: 'POST' }
    ),

  getMyAssignment: (eventId: string) =>
    apiRequest<{
      recipient: {
        id: string;
        name: string;
        preferences: GiftPreferences | null;
        wishlist: WishlistItem[];
      };
      revealedAt: string;
    }>(`/events/${encodeURIComponent(eventId)}/me/assignment`),

  withdrawParticipant: (
    eventId: string,
    payload: {
      participantId: string;
      expectedVersion?: number;
      idempotencyKey: string;
      policy?: WithdrawalPolicy;
    }
  ) =>
    apiRequest<{
      ok: boolean;
      scenario: string;
      strategy: string;
      affectedParticipantCount: number;
      preservedRevealCount: number;
      newVersion: number;
    }>(`/events/${encodeURIComponent(eventId)}/withdraw`, {
      method: 'POST',
      headers: { 'Idempotency-Key': payload.idempotencyKey },
      body: JSON.stringify(payload),
    }),
};
