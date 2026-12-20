import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  INITIAL_ACTIVITY,
  INITIAL_ADVENT_DOORS,
  INITIAL_DEMO_USER,
  INITIAL_EVENTS,
  INITIAL_PREFERENCES,
  INITIAL_WISHLIST,
  JOINABLE_DEMO_CODES,
} from '../data/mockData';
import type {
  ActivityItem,
  DemoUser,
  ExclusionRule,
  GiftEvent,
  GiftPreferences,
  MatchingResult,
  Participant,
  ParticipantNotification,
  WishlistItem,
  WithdrawalAuditRecord,
  WithdrawalPolicy,
} from '../types/giftora';
import { generateSecretSantaMatching } from '../utils/matchingEngine';
import {
  processParticipantWithdrawal,
  type WithdrawalResult,
} from '../utils/dropoutEngine';
import { isAwsBackendConfigured } from '../services/awsConfig';
import {
  cognitoRefreshIdToken,
  cognitoRestoreSession,
  cognitoSignOut,
} from '../services/cognitoAuth';
import {
  giftoraCloudApi,
  registerSessionExpiredHandler,
  registerTokenRefresher,
  setStoredIdToken,
} from '../services/giftoraApi';

interface StoredAccount extends DemoUser {
  /** Local-only non-cryptographic verifier tag; NEVER used as production auth. */
  localPassHash?: string;
  preferences: GiftPreferences;
  wishlist: WishlistItem[];
  openedAdventDays: number[];
  activities: ActivityItem[];
}

interface SharedStoreState {
  accountsByEmail: Record<string, StoredAccount>;
  events: GiftEvent[];
  /**
   * Local assignment storage: eventId -> { giverId -> receiverId }.
   * Intentionally NOT exposed directly via UI or context value.
   */
  localAssignmentsByEvent: Record<string, Record<string, string>>;
  revealedGiversByEvent: Record<string, string[]>;
  withdrawalAuditLog: WithdrawalAuditRecord[];
  notifications: ParticipantNotification[];
  processedIdempotencyKeys: string[];
}

interface ScopedAssignmentResult {
  matched: boolean;
  currentParticipant?: Participant;
  recipient?: Participant;
  matchedAt?: string;
}

interface AuthResult {
  ok: true;
  user: DemoUser;
}
interface AuthFailure {
  ok: false;
  error: string;
}

interface DemoStoreContextValue {
  isCloudMode: boolean;
  isSignedInDemo: boolean;
  user: DemoUser;
  events: GiftEvent[];
  cloudLoading: boolean;
  cloudError: string | null;
  refreshCloudEvents: () => Promise<void>;
  createCloudEvent: (
    event: Omit<GiftEvent, 'id' | 'inviteCode' | 'participants' | 'status'>
  ) => Promise<{ ok: true; event: GiftEvent } | { ok: false; error: string }>;
  joinCloudEventByCode: (
    code: string
  ) => Promise<{ ok: true; event: GiftEvent } | { ok: false; error: string }>;
  addCloudExclusion: (
    eventId: string,
    giverId: string,
    receiverId: string,
    bidirectional: boolean
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  runCloudMatching: (
    eventId: string
  ) => Promise<{ ok: true; activeCount: number; matchedAt: string } | { ok: false; error: string }>;
  fetchCloudAssignment: (
    eventId: string
  ) => Promise<{ ok: true; recipient: Participant; revealedAt: string } | { ok: false; error: string }>;
  withdrawCloudParticipant: (
    eventId: string,
    participantId: string,
    policy?: WithdrawalPolicy,
    idempotencyKey?: string
  ) => Promise<
    | { ok: true; message: string; affectedParticipantCount: number; preservedRevealCount: number }
    | { ok: false; error: string; requiresOrganizerAction: boolean }
  >;
  fetchCloudNotifications: (eventId: string) => Promise<ParticipantNotification[]>;
  fetchCloudPreferences: (
    eventId: string
  ) => Promise<
    | { ok: true; preferences: GiftPreferences | null; updatedAt: string | null }
    | { ok: false; error: string }
  >;
  saveCloudPreferences: (
    eventId: string,
    preferences: GiftPreferences
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  fetchCloudWishlist: (
    eventId: string
  ) => Promise<
    | { ok: true; items: WishlistItem[]; updatedAt: string | null }
    | { ok: false; error: string }
  >;
  saveCloudWishlist: (
    eventId: string,
    items: WishlistItem[]
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  preferences: GiftPreferences;
  wishlist: WishlistItem[];
  openedAdventDays: number[];
  activities: ActivityItem[];
  withdrawalAuditLog: WithdrawalAuditRecord[];
  notifications: ParticipantNotification[];
  processedIdempotencyKeys: string[];
  registerAccount: (name: string, email: string, password: string) => AuthResult | AuthFailure;
  loginAccount: (email: string, password: string) => AuthResult | AuthFailure;
  signInDemo: (email?: string, name?: string) => void;
  signOutDemo: () => void;
  updateUser: (patch: Partial<DemoUser>) => void;
  isHostOfEvent: (event: GiftEvent) => boolean;
  getMyRoleInEvent: (event: GiftEvent) => 'host' | 'member' | 'none';
  createDemoEvent: (
    event: Omit<GiftEvent, 'id' | 'inviteCode' | 'participants' | 'status'>
  ) => GiftEvent;
  joinDemoEventByCode: (
    code: string
  ) => { ok: true; event: GiftEvent } | { ok: false; error: string };
  addParticipant: (
    eventId: string,
    participant: Omit<Participant, 'id' | 'initials' | 'role'>
  ) => void;
  removeParticipant: (eventId: string, participantId: string) => void;
  addExclusion: (
    eventId: string,
    giverId: string,
    receiverId: string,
    bidirectional: boolean
  ) => { ok: true } | { ok: false; error: string };
  removeExclusion: (eventId: string, exclusionId: string) => void;
  runEventMatching: (eventId: string) => MatchingResult;
  resetEventMatching: (eventId: string) => void;
  getMyAssignmentForEvent: (eventId: string) => ScopedAssignmentResult;
  markMyAssignmentRevealed: (eventId: string) => void;
  withdrawParticipant: (
    eventId: string,
    participantId: string,
    policy?: WithdrawalPolicy,
    idempotencyKey?: string
  ) => WithdrawalResult;
  getEventAuditLog: (eventId: string) => WithdrawalAuditRecord[];
  getEventRevealedCount: (eventId: string) => number;
  getMyNotifications: () => ParticipantNotification[];
  updatePreferences: (next: GiftPreferences) => void;
  addWishlistItem: (item: Omit<WishlistItem, 'id'>) => void;
  updateWishlistItem: (id: string, patch: Partial<WishlistItem>) => void;
  removeWishlistItem: (id: string) => void;
  openAdventDay: (day: number) => void;
  logActivity: (item: Omit<ActivityItem, 'id' | 'timestamp'>) => void;
  resetDemoState: () => void;
}

const SHARED_STORAGE_KEY = 'giftora_workspace_v2';
const SESSION_EMAIL_KEY = 'giftora_tab_session_email';
const SIGNED_OUT_SENTINEL = '__signed_out__';

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'GF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Deterministic lightweight local hash (not a substitute for Cognito/bcrypt). */
function computeLocalPassHash(email: string, password: string): string {
  const salted = `giftora::${normalizeEmail(email)}::${password}`;
  let h1 = 0xdeadbeef ^ salted.length;
  let h2 = 0x41c6ce57 ^ salted.length;
  for (let i = 0; i < salted.length; i++) {
    const ch = salted.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16)}-${(h1 >>> 0).toString(16)}`;
}

function createEmptyPreferences(): GiftPreferences {
  return {
    favoriteCategories: [],
    hobbies: [],
    favoriteColors: [],
    favoriteBrands: [],
    likes: '',
    dislikes: '',
    dietaryNotes: '',
  };
}

const DEFAULT_EMAIL = normalizeEmail(INITIAL_DEMO_USER.email);

const DEFAULT_ACCOUNT: StoredAccount = {
  ...INITIAL_DEMO_USER,
  email: DEFAULT_EMAIL,
  preferences: INITIAL_PREFERENCES,
  wishlist: INITIAL_WISHLIST,
  openedAdventDays: [1, 2, 3],
  activities: INITIAL_ACTIVITY,
};

const DEFAULT_SHARED_STATE: SharedStoreState = {
  accountsByEmail: {
    [DEFAULT_EMAIL]: DEFAULT_ACCOUNT,
  },
  events: INITIAL_EVENTS.map((ev) => ({
    ...ev,
    participants: ev.participants.map((p) =>
      p.id === 'p-1' && p.role === 'host' ? { ...p, email: DEFAULT_EMAIL } : p
    ),
  })),
  localAssignmentsByEvent: {},
  revealedGiversByEvent: {},
  withdrawalAuditLog: [],
  notifications: [],
  processedIdempotencyKeys: [],
};

function loadSharedState(): SharedStoreState {
  try {
    const raw = window.localStorage.getItem(SHARED_STORAGE_KEY);
    if (!raw) return DEFAULT_SHARED_STATE;
    const parsed = JSON.parse(raw) as Partial<SharedStoreState>;
    const accounts =
      parsed.accountsByEmail && typeof parsed.accountsByEmail === 'object'
        ? parsed.accountsByEmail
        : { [DEFAULT_EMAIL]: DEFAULT_ACCOUNT };
    if (!accounts[DEFAULT_EMAIL]) {
      accounts[DEFAULT_EMAIL] = DEFAULT_ACCOUNT;
    }
    return {
      accountsByEmail: accounts,
      events:
        Array.isArray(parsed.events) && parsed.events.length > 0
          ? parsed.events
          : DEFAULT_SHARED_STATE.events,
      localAssignmentsByEvent:
        parsed.localAssignmentsByEvent && typeof parsed.localAssignmentsByEvent === 'object'
          ? parsed.localAssignmentsByEvent
          : {},
      revealedGiversByEvent:
        parsed.revealedGiversByEvent && typeof parsed.revealedGiversByEvent === 'object'
          ? parsed.revealedGiversByEvent
          : {},
      withdrawalAuditLog: Array.isArray(parsed.withdrawalAuditLog)
        ? parsed.withdrawalAuditLog
        : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      processedIdempotencyKeys: Array.isArray(parsed.processedIdempotencyKeys)
        ? parsed.processedIdempotencyKeys
        : [],
    };
  } catch {
    return DEFAULT_SHARED_STATE;
  }
}

function persistSharedState(next: SharedStoreState): void {
  try {
    window.localStorage.setItem(SHARED_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

function loadSessionEmail(): string | null {
  try {
    const stored = window.sessionStorage.getItem(SESSION_EMAIL_KEY);
    if (stored === SIGNED_OUT_SENTINEL) return null;
    if (stored && stored.trim()) return normalizeEmail(stored);
  } catch {
    // Ignore sessionStorage unavailability
  }
  return DEFAULT_EMAIL;
}

function persistSessionEmail(email: string | null): void {
  try {
    if (email) {
      window.sessionStorage.setItem(SESSION_EMAIL_KEY, normalizeEmail(email));
    } else {
      window.sessionStorage.setItem(SESSION_EMAIL_KEY, SIGNED_OUT_SENTINEL);
    }
  } catch {
    // Ignore sessionStorage unavailability
  }
}

function findCurrentParticipant(event: GiftEvent, user: DemoUser): Participant | undefined {
  const emailLower = normalizeEmail(user.email);
  return event.participants.find((p) => normalizeEmail(p.email) === emailLower);
}

function generateUniqueInviteCode(existingEvents: GiftEvent[]): string {
  const used = new Set(existingEvents.map((e) => e.inviteCode.toUpperCase()));
  for (let i = 0; i < 25; i++) {
    const candidate = `GIFT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    if (!used.has(candidate)) return candidate;
  }
  return `GIFT-${Date.now().toString(36).toUpperCase().slice(-6)}`;
}

function mapBackendEventToGiftEvent(payload: {
  event: Record<string, unknown>;
  participants: Array<{ id: string; name: string; role: 'host' | 'member'; status: string }>;
  exclusions: Array<{ id: string; giverId: string; receiverId: string; bidirectional: boolean }>;
}): GiftEvent {
  const raw = payload.event;
  const matchingStatus = raw.matchingStatus === 'matched' ? 'matched' : 'not-run';
  return {
    id: String(raw.id ?? ''),
    name: String(raw.name ?? 'Untitled Circle'),
    description: String(raw.description ?? ''),
    eventDate: String(raw.eventDate ?? ''),
    exchangeDate: String(raw.exchangeDate ?? ''),
    budgetMin: Number(raw.budgetMin ?? 0),
    budgetMax: Number(raw.budgetMax ?? 0),
    currency: String(raw.currency ?? 'USD'),
    deliveryMode:
      raw.deliveryMode === 'shipped' || raw.deliveryMode === 'hybrid'
        ? raw.deliveryMode
        : 'in-person',
    participantLimit: Number(raw.participantLimit ?? 20),
    activeMemberCount:
      typeof raw.activeMemberCount === 'number' ? raw.activeMemberCount : undefined,
    status: matchingStatus === 'matched' ? 'active' : 'upcoming',
    inviteCode: String(raw.inviteCode ?? ''),
    organizerId: raw.organizerId ? String(raw.organizerId) : undefined,
    exchangePreferences: String(raw.exchangePreferences ?? 'Wrapped gifts with a clue card.'),
    exclusionRules: String(raw.exclusionRules ?? 'Configured by the event organizer.'),
    exclusions: payload.exclusions ?? [],
    matchingStatus,
    matchedAt: raw.matchedAt ? String(raw.matchedAt) : undefined,
    version: typeof raw.version === 'number' ? raw.version : 1,
    participants: (payload.participants ?? []).map((p) => ({
      id: p.id,
      name: p.name,
      email: '',
      initials: makeInitials(p.name),
      role: p.role,
      status:
        p.status === 'withdrawn' ||
        p.status === 'preferences-set' ||
        p.status === 'invited'
          ? p.status
          : 'joined',
    })),
  };
}

function mapBackendAuditLog(
  eventId: string,
  entries: Array<Record<string, unknown>> | undefined
): WithdrawalAuditRecord[] {
  return (entries ?? []).map((entry, idx) => ({
    id: String(entry.id ?? `audit-${eventId}-${idx}`),
    eventId,
    withdrawnParticipantId: String(entry.withdrawnParticipantId ?? ''),
    withdrawnParticipantName: String(entry.withdrawnParticipantName ?? 'Participant'),
    scenario:
      entry.scenario === 'before-matching' ||
      entry.scenario === 'after-matching-no-reveals' ||
      entry.scenario === 'after-matching-partial-reveal'
        ? entry.scenario
        : 'before-matching',
    policyApplied:
      entry.policyApplied === 'controlled-rematch'
        ? 'controlled-rematch'
        : 'preserve-revealed',
    strategy:
      entry.strategy === 'removed-before-matching' ||
      entry.strategy === 'full-rematch-unrevealed' ||
      entry.strategy === 'minimal-splice' ||
      entry.strategy === 'constrained-resolve-preserved-revealed' ||
      entry.strategy === 'controlled-rematch' ||
      entry.strategy === 'rejected'
        ? entry.strategy
        : 'removed-before-matching',
    affectedParticipantCount: Number(entry.affectedParticipantCount ?? 0),
    preservedRevealCount: Number(entry.preservedRevealCount ?? 0),
    timestamp: String(entry.timestamp ?? ''),
    idempotencyKey: String(entry.idempotencyKey ?? ''),
    summary: String(
      entry.summary ??
        `${String(entry.withdrawnParticipantName ?? 'Participant')} withdrew (${Number(
          entry.affectedParticipantCount ?? 0
        )} updated, ${Number(entry.preservedRevealCount ?? 0)} preserved).`
    ),
  }));
}

const DemoStoreContext = createContext<DemoStoreContextValue | null>(null);

export const DemoStoreProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const isCloudMode = isAwsBackendConfigured();
  const [shared, setShared] = useState<SharedStoreState>(loadSharedState);
  const [sessionEmail, setSessionEmail] = useState<string | null>(loadSessionEmail);
  const [cloudEvents, setCloudEvents] = useState<GiftEvent[]>([]);
  const [cloudAuditByEvent, setCloudAuditByEvent] = useState<
    Record<string, WithdrawalAuditRecord[]>
  >({});
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);

  // Sync changes made in OTHER browser tabs without overwriting this tab's sessionEmail!
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === SHARED_STORAGE_KEY && event.newValue) {
        setShared(loadSharedState());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Restore Cognito session on app load/refresh and wire 401 token refresh when AWS is configured
  useEffect(() => {
    if (!isAwsBackendConfigured()) return;

    let cancelled = false;
    registerTokenRefresher(cognitoRefreshIdToken);
    registerSessionExpiredHandler(() => {
      if (cancelled) return;
      persistSessionEmail(null);
      setSessionEmail(null);
    });

    void cognitoRestoreSession().then((restoredUser) => {
      if (cancelled) return;
      if (!restoredUser) {
        setStoredIdToken(null);
        persistSessionEmail(null);
        setSessionEmail(null);
        return;
      }

      const targetEmail = normalizeEmail(restoredUser.email);
      setShared((prev) => {
        const existing = prev.accountsByEmail[targetEmail];
        const nextAccount: StoredAccount = existing
          ? {
              ...existing,
              id: restoredUser.id,
              name: restoredUser.name || existing.name,
              initials: makeInitials(restoredUser.name || existing.name),
            }
          : {
              id: restoredUser.id,
              name: restoredUser.name,
              email: targetEmail,
              initials: makeInitials(restoredUser.name),
              tagline: 'Excited for this season’s Secret Santa',
              location: '',
              notifications: {
                eventReminders: true,
                wishlistUpdates: true,
                adventDailyPrompt: true,
                giftDetectiveTips: false,
              },
              preferences: createEmptyPreferences(),
              wishlist: [],
              openedAdventDays: [1, 2, 3],
              activities: [],
            };
        const nextShared: SharedStoreState = {
          ...prev,
          accountsByEmail: {
            ...prev.accountsByEmail,
            [targetEmail]: nextAccount,
          },
        };
        persistSharedState(nextShared);
        return nextShared;
      });
      persistSessionEmail(targetEmail);
      setSessionEmail(targetEmail);
    });

    return () => {
      cancelled = true;
      registerTokenRefresher(null);
      registerSessionExpiredHandler(null);
    };
  }, []);

  const updateShared = useCallback(
    (updater: (prev: SharedStoreState) => SharedStoreState) => {
      setShared((prev) => {
        const next = updater(prev);
        persistSharedState(next);
        return next;
      });
    },
    []
  );

  const activeEmail = sessionEmail ? normalizeEmail(sessionEmail) : DEFAULT_EMAIL;
  const activeAccount: StoredAccount =
    shared.accountsByEmail[activeEmail] ?? {
      ...DEFAULT_ACCOUNT,
      id: `user-${activeEmail}`,
      email: activeEmail,
      name: activeEmail.split('@')[0] || 'Guest',
      initials: makeInitials(activeEmail.split('@')[0] || 'Guest'),
      preferences: createEmptyPreferences(),
      wishlist: [],
      openedAdventDays: [],
      activities: [],
    };

  const activeUser: DemoUser = {
    id: activeAccount.id,
    name: activeAccount.name,
    email: activeAccount.email,
    initials: activeAccount.initials,
    tagline: activeAccount.tagline,
    location: activeAccount.location,
    notifications: activeAccount.notifications,
  };

  const isSignedInDemo = sessionEmail !== null;

  const updateActiveAccount = useCallback(
    (updater: (account: StoredAccount) => StoredAccount) => {
      const targetEmail = sessionEmail ? normalizeEmail(sessionEmail) : DEFAULT_EMAIL;
      updateShared((prev) => {
        const current = prev.accountsByEmail[targetEmail] ?? {
          ...DEFAULT_ACCOUNT,
          email: targetEmail,
          preferences: createEmptyPreferences(),
          wishlist: [],
          openedAdventDays: [],
          activities: [],
        };
        return {
          ...prev,
          accountsByEmail: {
            ...prev.accountsByEmail,
            [targetEmail]: updater(current),
          },
        };
      });
    },
    [sessionEmail, updateShared]
  );

  const logActivity = (item: Omit<ActivityItem, 'id' | 'timestamp'>) => {
    updateActiveAccount((acc) => ({
      ...acc,
      activities: [
        { ...item, id: `act-${Date.now()}`, timestamp: 'Just now' },
        ...acc.activities.slice(0, 9),
      ],
    }));
  };

  const registerAccount: DemoStoreContextValue['registerAccount'] = (
    name,
    email,
    password
  ) => {
    const cleanName = name.trim();
    const cleanEmail = normalizeEmail(email);
    if (!cleanName) return { ok: false, error: 'Please enter your display name.' };
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    if (password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }

    const latest = loadSharedState();
    if (latest.accountsByEmail[cleanEmail]) {
      return {
        ok: false,
        error: 'An account with this email already exists. Please sign in instead.',
      };
    }

    const newAccount: StoredAccount = {
      id: `user-${Date.now().toString(36)}`,
      name: cleanName,
      email: cleanEmail,
      initials: makeInitials(cleanName),
      tagline: 'Excited for this season’s Secret Santa',
      location: '',
      notifications: {
        eventReminders: true,
        wishlistUpdates: true,
        adventDailyPrompt: true,
        giftDetectiveTips: false,
      },
      localPassHash: computeLocalPassHash(cleanEmail, password),
      preferences: createEmptyPreferences(),
      wishlist: [],
      openedAdventDays: [1, 2, 3],
      activities: [
        {
          id: `act-${Date.now()}`,
          title: 'Joined GIFTORA',
          description: 'Your personal Secret Santa profile is ready.',
          timestamp: 'Just now',
          category: 'event',
        },
      ],
    };

    const nextShared: SharedStoreState = {
      ...latest,
      accountsByEmail: {
        ...latest.accountsByEmail,
        [cleanEmail]: newAccount,
      },
    };
    persistSharedState(nextShared);
    setShared(nextShared);
    persistSessionEmail(cleanEmail);
    setSessionEmail(cleanEmail);

    return {
      ok: true,
      user: {
        id: newAccount.id,
        name: newAccount.name,
        email: newAccount.email,
        initials: newAccount.initials,
        tagline: newAccount.tagline,
        location: newAccount.location,
        notifications: newAccount.notifications,
      },
    };
  };

  const loginAccount: DemoStoreContextValue['loginAccount'] = (email, password) => {
    const cleanEmail = normalizeEmail(email);
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    if (password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }

    const latest = loadSharedState();
    const existing = latest.accountsByEmail[cleanEmail];
    if (!existing) {
      return {
        ok: false,
        error: 'No account found with that email. Please create an account first.',
      };
    }

    if (existing.localPassHash) {
      const provided = computeLocalPassHash(cleanEmail, password);
      if (provided !== existing.localPassHash) {
        return { ok: false, error: 'Incorrect password. Please try again.' };
      }
    }

    setShared(latest);
    persistSessionEmail(cleanEmail);
    setSessionEmail(cleanEmail);

    return {
      ok: true,
      user: {
        id: existing.id,
        name: existing.name,
        email: existing.email,
        initials: existing.initials,
        tagline: existing.tagline,
        location: existing.location,
        notifications: existing.notifications,
      },
    };
  };

  const signInDemo = (email?: string, name?: string) => {
    const targetEmail = normalizeEmail(email || activeUser.email);
    const latest = loadSharedState();
    const existing = latest.accountsByEmail[targetEmail];
    const resolvedName = name?.trim() || existing?.name || targetEmail.split('@')[0] || 'Guest';

    const nextAccount: StoredAccount = existing
      ? { ...existing, name: name?.trim() ? name.trim() : existing.name, initials: makeInitials(resolvedName) }
      : {
          id: `user-${Date.now().toString(36)}`,
          name: resolvedName,
          email: targetEmail,
          initials: makeInitials(resolvedName),
          tagline: 'Excited for this season’s Secret Santa',
          location: '',
          notifications: {
            eventReminders: true,
            wishlistUpdates: true,
            adventDailyPrompt: true,
            giftDetectiveTips: false,
          },
          preferences: createEmptyPreferences(),
          wishlist: [],
          openedAdventDays: [1, 2, 3],
          activities: [],
        };

    const nextShared: SharedStoreState = {
      ...latest,
      accountsByEmail: {
        ...latest.accountsByEmail,
        [targetEmail]: nextAccount,
      },
    };
    persistSharedState(nextShared);
    setShared(nextShared);
    persistSessionEmail(targetEmail);
    setSessionEmail(targetEmail);
  };

  const signOutDemo = () => {
    if (isAwsBackendConfigured()) {
      setStoredIdToken(null);
      void cognitoSignOut();
    }
    persistSessionEmail(null);
    setSessionEmail(null);
  };

  const updateUser = (patch: Partial<DemoUser>) => {
    const nextEmail = patch.email ? normalizeEmail(patch.email) : undefined;
    updateActiveAccount((acc) => {
      const nextName = patch.name ?? acc.name;
      return {
        ...acc,
        ...patch,
        email: nextEmail ?? acc.email,
        initials: makeInitials(nextName),
      };
    });
  };

  const refreshCloudEvents = useCallback(async () => {
    if (!isCloudMode) return;
    setCloudLoading(true);
    setCloudError(null);
    try {
      const listRes = await giftoraCloudApi.listEvents();
      const detailed = await Promise.all(
        (listRes.events ?? []).map((item) => giftoraCloudApi.getEvent(item.eventId))
      );
      setCloudEvents(detailed.map(mapBackendEventToGiftEvent));
      const nextAudit: Record<string, WithdrawalAuditRecord[]> = {};
      detailed.forEach((d) => {
        const eid = String(d.event.id ?? '');
        if (eid) nextAudit[eid] = mapBackendAuditLog(eid, d.auditLog);
      });
      setCloudAuditByEvent(nextAudit);
    } catch (err) {
      setCloudError(
        err instanceof Error ? err.message : 'Unable to load events from the server.'
      );
    } finally {
      setCloudLoading(false);
    }
  }, [isCloudMode]);

  const createCloudEvent: DemoStoreContextValue['createCloudEvent'] = async (input) => {
    if (!isCloudMode) {
      return { ok: false, error: 'Cloud backend is not configured.' };
    }
    try {
      const created = await giftoraCloudApi.createEvent(input);
      const detail = await giftoraCloudApi.getEvent(created.id);
      const mapped = mapBackendEventToGiftEvent(detail);
      setCloudEvents((prev) => [mapped, ...prev.filter((e) => e.id !== mapped.id)]);
      setCloudError(null);
      return { ok: true, event: mapped };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to create event.',
      };
    }
  };

  const joinCloudEventByCode: DemoStoreContextValue['joinCloudEventByCode'] = async (
    code
  ) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      return { ok: false, error: 'Please enter an invitation code.' };
    }
    if (!isCloudMode) {
      return { ok: false, error: 'Cloud backend is not configured.' };
    }
    try {
      const res = await giftoraCloudApi.joinEvent(normalized);
      const detail = await giftoraCloudApi.getEvent(res.eventId);
      const mapped = mapBackendEventToGiftEvent(detail);
      setCloudEvents((prev) => [mapped, ...prev.filter((e) => e.id !== mapped.id)]);
      setCloudError(null);
      return { ok: true, event: mapped };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to join event.',
      };
    }
  };

  const refreshSingleCloudEvent = useCallback(async (eventId: string) => {
    const detail = await giftoraCloudApi.getEvent(eventId);
    const mapped = mapBackendEventToGiftEvent(detail);
    setCloudEvents((prev) => [mapped, ...prev.filter((e) => e.id !== mapped.id)]);
    setCloudAuditByEvent((prev) => ({
      ...prev,
      [eventId]: mapBackendAuditLog(eventId, detail.auditLog),
    }));
    return mapped;
  }, []);

  const addCloudExclusion: DemoStoreContextValue['addCloudExclusion'] = async (
    eventId,
    giverId,
    receiverId,
    bidirectional
  ) => {
    if (!isCloudMode) {
      return { ok: false, error: 'Cloud backend is not configured.' };
    }
    try {
      await giftoraCloudApi.addExclusion(eventId, { giverId, receiverId, bidirectional });
      await refreshSingleCloudEvent(eventId);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to add exclusion rule.',
      };
    }
  };

  const runCloudMatching: DemoStoreContextValue['runCloudMatching'] = async (eventId) => {
    if (!isCloudMode) {
      return { ok: false, error: 'Cloud backend is not configured.' };
    }
    try {
      const res = await giftoraCloudApi.runMatching(eventId);
      await refreshSingleCloudEvent(eventId);
      return {
        ok: true,
        activeCount: Number(
          (res as { activeCount?: number }).activeCount ??
            cloudEvents.find((e) => e.id === eventId)?.participants.length ??
            0
        ),
        matchedAt: res.matchedAt,
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to run matching.',
      };
    }
  };

  const fetchCloudAssignment: DemoStoreContextValue['fetchCloudAssignment'] = async (
    eventId
  ) => {
    if (!isCloudMode) {
      return { ok: false, error: 'Cloud backend is not configured.' };
    }
    try {
      const res = await giftoraCloudApi.getMyAssignment(eventId);
      const r = res.recipient;
      // Intentionally NOT persisted to localStorage or cloudEvents
      return {
        ok: true,
        recipient: {
          id: r.id,
          name: r.name,
          email: '',
          initials: makeInitials(r.name),
          status: 'joined',
          role: 'member',
          preferences: r.preferences ?? undefined,
          wishlistPreview: r.wishlist ?? [],
        },
        revealedAt: res.revealedAt,
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to load your assignment.',
      };
    }
  };

  const withdrawCloudParticipant: DemoStoreContextValue['withdrawCloudParticipant'] = async (
    eventId,
    participantId,
    policy = 'preserve-revealed',
    idempotencyKey = `wd-${eventId}-${participantId}-${policy}-${Date.now()}`
  ) => {
    if (!isCloudMode) {
      return {
        ok: false,
        error: 'Cloud backend is not configured.',
        requiresOrganizerAction: false,
      };
    }
    const ev = cloudEvents.find((e) => e.id === eventId);
    try {
      const res = await giftoraCloudApi.withdrawParticipant(eventId, {
        participantId,
        expectedVersion: ev?.version,
        idempotencyKey,
        policy,
      });
      await refreshSingleCloudEvent(eventId);
      const msg = `Withdrawal processed (${res.scenario.replace(/-/g, ' ')}): ${res.affectedParticipantCount} participant(s) updated, ${res.preservedRevealCount} revealed assignment(s) preserved.`;
      return {
        ok: true,
        message: msg,
        affectedParticipantCount: res.affectedParticipantCount,
        preservedRevealCount: res.preservedRevealCount,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to withdraw participant.';
      const requiresOrganizerAction =
        /organizer authorization|controlled rematch|mathematically impossible/i.test(message);
      return { ok: false, error: message, requiresOrganizerAction };
    }
  };

  const fetchCloudNotifications: DemoStoreContextValue['fetchCloudNotifications'] = async (
    eventId
  ) => {
    if (!isCloudMode) return [];
    try {
      const res = await giftoraCloudApi.getMyNotifications(eventId);
      return (res.notifications ?? []).map((n, idx) => ({
        id: `cloud-notif-${eventId}-${idx}-${n.createdAt}`,
        eventId,
        recipientParticipantId: n.recipientId,
        title: n.title,
        message: n.message,
        severity: 'action-required',
        createdAt: n.createdAt,
        read: Boolean(n.read),
      }));
    } catch {
      return [];
    }
  };

  const fetchCloudPreferences: DemoStoreContextValue['fetchCloudPreferences'] = useCallback(
    async (eventId) => {
      if (!isCloudMode) {
        return { ok: false, error: 'AWS backend is not configured in this deployment.' };
      }
      const cleanEventId = eventId.trim();
      if (!cleanEventId) {
        return { ok: false, error: 'Please select an event first.' };
      }
      try {
        const res = await giftoraCloudApi.getMyPreferences(cleanEventId);
        return {
          ok: true,
          preferences: res.preferences ?? null,
          updatedAt: res.updatedAt ?? null,
        };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Unable to load preferences right now. Please try again.',
        };
      }
    },
    [isCloudMode]
  );

  const saveCloudPreferences: DemoStoreContextValue['saveCloudPreferences'] = async (
    eventId,
    nextPreferences
  ) => {
    if (!isCloudMode) {
      return { ok: false, error: 'AWS backend is not configured in this deployment.' };
    }
    const cleanEventId = eventId.trim();
    if (!cleanEventId) {
      return { ok: false, error: 'Please select an event first.' };
    }
    try {
      await giftoraCloudApi.saveMyPreferences(cleanEventId, nextPreferences);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Unable to save preferences right now. Please try again.',
      };
    }
  };

  const fetchCloudWishlist: DemoStoreContextValue['fetchCloudWishlist'] = useCallback(
    async (eventId) => {
      if (!isCloudMode) {
        return { ok: false, error: 'AWS backend is not configured in this deployment.' };
      }
      const cleanEventId = eventId.trim();
      if (!cleanEventId) {
        return { ok: false, error: 'Please select an event first.' };
      }
      try {
        const res = await giftoraCloudApi.getMyWishlist(cleanEventId);
        return {
          ok: true,
          items: Array.isArray(res.items) ? res.items : [],
          updatedAt: res.updatedAt ?? null,
        };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Unable to load wishlist right now. Please try again.',
        };
      }
    },
    [isCloudMode]
  );

  const saveCloudWishlist: DemoStoreContextValue['saveCloudWishlist'] = async (
    eventId,
    items
  ) => {
    if (!isCloudMode) {
      return { ok: false, error: 'AWS backend is not configured in this deployment.' };
    }
    const cleanEventId = eventId.trim();
    if (!cleanEventId) {
      return { ok: false, error: 'Please select an event first.' };
    }
    try {
      await giftoraCloudApi.saveMyWishlist(cleanEventId, items);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Unable to save wishlist right now. Please try again.',
      };
    }
  };

  // Load cloud events whenever a Cognito session becomes active
  useEffect(() => {
    if (!isCloudMode) return;
    if (sessionEmail) {
      void refreshCloudEvents();
    } else {
      setCloudEvents([]);
      setCloudAuditByEvent({});
      setCloudError(null);
    }
  }, [isCloudMode, sessionEmail, refreshCloudEvents]);

  const isHostOfEvent = (event: GiftEvent): boolean => {
    if (isCloudMode) {
      if (event.organizerId && event.organizerId === activeUser.id) return true;
      return event.participants.some((p) => p.id === activeUser.id && p.role === 'host');
    }
    const me = findCurrentParticipant(event, activeUser);
    return me?.role === 'host';
  };

  const getMyRoleInEvent = (event: GiftEvent): 'host' | 'member' | 'none' => {
    if (isCloudMode) {
      if (event.organizerId && event.organizerId === activeUser.id) return 'host';
      const meCloud = event.participants.find((p) => p.id === activeUser.id);
      return meCloud ? meCloud.role : 'none';
    }
    const me = findCurrentParticipant(event, activeUser);
    if (!me) return 'none';
    return me.role;
  };

  const createDemoEvent: DemoStoreContextValue['createDemoEvent'] = (input) => {
    const latest = loadSharedState();
    const code = generateUniqueInviteCode(latest.events);
    const newEvent: GiftEvent = {
      ...input,
      id: `event-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      inviteCode: code,
      status: 'upcoming',
      exclusions: [],
      matchingStatus: 'not-run',
      version: 1,
      participants: [
        {
          id: `host-${Date.now().toString(36)}`,
          name: activeUser.name,
          email: activeUser.email,
          initials: activeUser.initials,
          status: 'preferences-set',
          role: 'host',
          note: 'Event organizer',
        },
      ],
    };

    const nextShared: SharedStoreState = {
      ...latest,
      events: [newEvent, ...latest.events],
      accountsByEmail: {
        ...latest.accountsByEmail,
        [activeEmail]: {
          ...activeAccount,
          activities: [
            {
              id: `act-${Date.now()}`,
              title: `Created "${newEvent.name}"`,
              description: `Circle ready with invitation code ${code}.`,
              timestamp: 'Just now',
              category: 'event',
            },
            ...activeAccount.activities.slice(0, 9),
          ],
        },
      },
    };
    persistSharedState(nextShared);
    setShared(nextShared);
    return newEvent;
  };

  const joinDemoEventByCode: DemoStoreContextValue['joinDemoEventByCode'] = (code) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      return { ok: false, error: 'Please enter an invitation code.' };
    }

    // Always read the latest persisted events so codes created in another tab are visible immediately
    const latest = loadSharedState();
    const existing = latest.events.find(
      (e) => e.inviteCode.trim().toUpperCase() === normalized
    );

    if (existing) {
      const myEmail = normalizeEmail(activeUser.email);
      const existingMember = existing.participants.find(
        (p) => normalizeEmail(p.email) === myEmail
      );

      if (existingMember) {
        if (existingMember.status === 'withdrawn') {
          return {
            ok: false,
            error: `You previously withdrew from "${existing.name}". Ask the host to update your membership.`,
          };
        }
        return {
          ok: false,
          error: `You are already a member of "${existing.name}".`,
        };
      }

      if (existing.matchingStatus === 'matched') {
        return {
          ok: false,
          error: `Matching is already sealed for "${existing.name}", so new guests can no longer join.`,
        };
      }

      const activeCount = existing.participants.filter((p) => p.status !== 'withdrawn').length;
      if (activeCount >= existing.participantLimit) {
        return {
          ok: false,
          error: `"${existing.name}" has reached its participant limit (${existing.participantLimit}).`,
        };
      }

      const updatedEvent: GiftEvent = {
        ...existing,
        version: (existing.version ?? 1) + 1,
        participants: [
          ...existing.participants,
          {
            id: `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
            name: activeUser.name,
            email: activeUser.email,
            initials: activeUser.initials,
            status: 'joined',
            role: 'member',
            preferences: activeAccount.preferences,
            wishlistPreview: activeAccount.wishlist.slice(0, 3),
          },
        ],
      };

      const nextShared: SharedStoreState = {
        ...latest,
        events: latest.events.map((ev) => (ev.id === existing.id ? updatedEvent : ev)),
        accountsByEmail: {
          ...latest.accountsByEmail,
          [activeEmail]: {
            ...activeAccount,
            activities: [
              {
                id: `act-${Date.now()}`,
                title: `Joined "${updatedEvent.name}"`,
                description: `Joined using invitation code ${normalized}.`,
                timestamp: 'Just now',
                category: 'event',
              },
              ...activeAccount.activities.slice(0, 9),
            ],
          },
        },
      };
      persistSharedState(nextShared);
      setShared(nextShared);
      return { ok: true, event: updatedEvent };
    }

    const template = JOINABLE_DEMO_CODES[normalized];
    if (!template) {
      return {
        ok: false,
        error: `No event found for invitation code "${normalized}". Double-check the code with your host.`,
      };
    }

    const joinedEvent: GiftEvent = {
      ...template,
      exclusions: template.exclusions ?? [],
      matchingStatus: template.matchingStatus ?? 'not-run',
      version: 1,
      participants: [
        ...template.participants,
        {
          id: `p-${Date.now().toString(36)}`,
          name: activeUser.name,
          email: activeUser.email,
          initials: activeUser.initials,
          status: 'joined',
          role: 'member',
        },
      ],
    };

    const nextShared: SharedStoreState = {
      ...latest,
      events: [joinedEvent, ...latest.events],
      accountsByEmail: {
        ...latest.accountsByEmail,
        [activeEmail]: {
          ...activeAccount,
          activities: [
            {
              id: `act-${Date.now()}`,
              title: `Joined "${joinedEvent.name}"`,
              description: `Joined using invitation code ${normalized}.`,
              timestamp: 'Just now',
              category: 'event',
            },
            ...activeAccount.activities.slice(0, 9),
          ],
        },
      },
    };
    persistSharedState(nextShared);
    setShared(nextShared);
    return { ok: true, event: joinedEvent };
  };

  const addParticipant: DemoStoreContextValue['addParticipant'] = (
    eventId,
    participant
  ) => {
    updateShared((prev) => ({
      ...prev,
      events: prev.events.map((ev) => {
        if (ev.id !== eventId) return ev;
        const newPerson: Participant = {
          ...participant,
          id: `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
          initials: makeInitials(participant.name),
          role: 'member',
        };
        return {
          ...ev,
          participants: [...ev.participants, newPerson],
        };
      }),
    }));
  };

  const removeParticipant: DemoStoreContextValue['removeParticipant'] = (
    eventId,
    participantId
  ) => {
    updateShared((prev) => ({
      ...prev,
      events: prev.events.map((ev) => {
        if (ev.id !== eventId) return ev;
        return {
          ...ev,
          participants: ev.participants.filter((p) => p.id !== participantId),
          exclusions: (ev.exclusions ?? []).filter(
            (ex) => ex.giverId !== participantId && ex.receiverId !== participantId
          ),
        };
      }),
    }));
  };

  const addExclusion: DemoStoreContextValue['addExclusion'] = (
    eventId,
    giverId,
    receiverId,
    bidirectional
  ) => {
    if (!giverId || !receiverId) {
      return { ok: false, error: 'Select both participants to create an exclusion rule.' };
    }
    if (giverId === receiverId) {
      return {
        ok: false,
        error: 'Self-assignment is always prevented automatically.',
      };
    }

    const ev = shared.events.find((e) => e.id === eventId);
    if (!ev) return { ok: false, error: 'Event not found.' };

    const existing = ev.exclusions ?? [];
    const dup = existing.some(
      (r) =>
        (r.giverId === giverId && r.receiverId === receiverId) ||
        (r.bidirectional && r.giverId === receiverId && r.receiverId === giverId)
    );
    if (dup) {
      return { ok: false, error: 'That exclusion rule already exists.' };
    }

    const newRule: ExclusionRule = {
      id: `ex-${Date.now()}`,
      giverId,
      receiverId,
      bidirectional,
    };

    updateShared((prev) => ({
      ...prev,
      events: prev.events.map((item) =>
        item.id === eventId
          ? { ...item, exclusions: [...(item.exclusions ?? []), newRule] }
          : item
      ),
    }));

    return { ok: true };
  };

  const removeExclusion: DemoStoreContextValue['removeExclusion'] = (
    eventId,
    exclusionId
  ) => {
    updateShared((prev) => ({
      ...prev,
      events: prev.events.map((item) =>
        item.id === eventId
          ? {
              ...item,
              exclusions: (item.exclusions ?? []).filter((ex) => ex.id !== exclusionId),
            }
          : item
      ),
    }));
  };

  const runEventMatching: DemoStoreContextValue['runEventMatching'] = (eventId) => {
    const ev = shared.events.find((e) => e.id === eventId);
    if (!ev) {
      return {
        ok: false,
        reason: 'insufficient-participants',
        error: 'Event not found.',
      };
    }

    const activeParticipants = ev.participants.filter((p) => p.status !== 'withdrawn');
    const result = generateSecretSantaMatching(activeParticipants, ev.exclusions ?? []);
    if (!result.ok) {
      return result;
    }

    const matchedAt = new Date().toLocaleString();
    updateShared((prev) => {
      const nextRevealed = { ...prev.revealedGiversByEvent };
      delete nextRevealed[eventId];
      return {
        ...prev,
        localAssignmentsByEvent: {
          ...prev.localAssignmentsByEvent,
          [eventId]: result.assignments,
        },
        revealedGiversByEvent: nextRevealed,
        events: prev.events.map((item) =>
          item.id === eventId
            ? {
                ...item,
                matchingStatus: 'matched',
                matchedAt,
                version: (item.version ?? 1) + 1,
              }
            : item
        ),
        accountsByEmail: {
          ...prev.accountsByEmail,
          [activeEmail]: {
            ...activeAccount,
            activities: [
              {
                id: `act-${Date.now()}`,
                title: `Matched "${ev.name}"`,
                description: `Matching completed for ${activeParticipants.length} active participants. Assignments remain private.`,
                timestamp: 'Just now',
                category: 'event',
              },
              ...activeAccount.activities.slice(0, 9),
            ],
          },
        },
      };
    });

    return result;
  };

  const resetEventMatching: DemoStoreContextValue['resetEventMatching'] = (eventId) => {
    const ev = shared.events.find((e) => e.id === eventId);
    updateShared((prev) => {
      const nextAssignments = { ...prev.localAssignmentsByEvent };
      delete nextAssignments[eventId];
      const nextRevealed = { ...prev.revealedGiversByEvent };
      delete nextRevealed[eventId];
      return {
        ...prev,
        localAssignmentsByEvent: nextAssignments,
        revealedGiversByEvent: nextRevealed,
        events: prev.events.map((item) =>
          item.id === eventId
            ? {
                ...item,
                matchingStatus: 'not-run',
                matchedAt: undefined,
                version: (item.version ?? 1) + 1,
              }
            : item
        ),
        accountsByEmail: ev
          ? {
              ...prev.accountsByEmail,
              [activeEmail]: {
                ...activeAccount,
                activities: [
                  {
                    id: `act-${Date.now()}`,
                    title: `Reset matching for "${ev.name}"`,
                    description: 'Cleared existing assignments for this circle.',
                    timestamp: 'Just now',
                    category: 'event',
                  },
                  ...activeAccount.activities.slice(0, 9),
                ],
              },
            }
          : prev.accountsByEmail,
      };
    });
  };

  const getMyAssignmentForEvent: DemoStoreContextValue['getMyAssignmentForEvent'] = (
    eventId
  ) => {
    const ev = shared.events.find((e) => e.id === eventId);
    if (!ev) return { matched: false };

    const eventMap = shared.localAssignmentsByEvent[eventId];
    if (!eventMap) return { matched: false };

    const me = findCurrentParticipant(ev, activeUser);
    if (!me || me.status === 'withdrawn') return { matched: false };

    const recipientId = eventMap[me.id];
    const recipient = ev.participants.find((p) => p.id === recipientId);
    if (!recipient) return { matched: false };

    return {
      matched: true,
      currentParticipant: me,
      recipient,
      matchedAt: ev.matchedAt,
    };
  };

  const markMyAssignmentRevealed: DemoStoreContextValue['markMyAssignmentRevealed'] = (
    eventId
  ) => {
    const ev = shared.events.find((e) => e.id === eventId);
    if (!ev) return;
    const me = findCurrentParticipant(ev, activeUser);
    if (!me || me.status === 'withdrawn') return;

    updateShared((prev) => {
      const current = prev.revealedGiversByEvent[eventId] ?? [];
      if (current.includes(me.id)) return prev;
      return {
        ...prev,
        revealedGiversByEvent: {
          ...prev.revealedGiversByEvent,
          [eventId]: [...current, me.id],
        },
      };
    });
  };

  const withdrawParticipant: DemoStoreContextValue['withdrawParticipant'] = (
    eventId,
    participantId,
    policy = 'preserve-revealed',
    idempotencyKey = `wd-${eventId}-${participantId}-${policy}-${Date.now()}`
  ) => {
    const latest = loadSharedState();
    const ev = latest.events.find((e) => e.id === eventId);
    if (!ev) {
      return {
        ok: false,
        reason: 'participant-not-found',
        requiresOrganizerAction: false,
        error: 'Event not found.',
      };
    }

    const currentVersion = ev.version ?? 1;
    const result = processParticipantWithdrawal({
      eventId,
      participants: ev.participants,
      exclusions: ev.exclusions ?? [],
      matchingStatus: ev.matchingStatus ?? 'not-run',
      currentAssignments: latest.localAssignmentsByEvent[eventId] ?? {},
      revealedGiverIds: latest.revealedGiversByEvent[eventId] ?? [],
      withdrawnParticipantId: participantId,
      currentVersion,
      expectedVersion: currentVersion,
      idempotencyKey,
      processedIdempotencyKeys: latest.processedIdempotencyKeys,
      policy,
    });

    if (!result.ok) {
      if (result.auditRecord) {
        updateShared((prev) => ({
          ...prev,
          withdrawalAuditLog: [result.auditRecord!, ...prev.withdrawalAuditLog.slice(0, 29)],
        }));
      }
      return result;
    }

    if (result.idempotentReplay) {
      return result;
    }

    const nextAssignments = { ...latest.localAssignmentsByEvent };
    if (Object.keys(result.nextAssignments).length > 0) {
      nextAssignments[eventId] = result.nextAssignments;
    } else {
      delete nextAssignments[eventId];
    }

    const prevRevealed = latest.revealedGiversByEvent[eventId] ?? [];
    const nextRevealed =
      result.strategy === 'controlled-rematch' ||
      result.strategy === 'full-rematch-unrevealed'
        ? []
        : prevRevealed.filter((id) => id !== participantId);

    const nextShared: SharedStoreState = {
      ...latest,
      localAssignmentsByEvent: nextAssignments,
      revealedGiversByEvent: {
        ...latest.revealedGiversByEvent,
        [eventId]: nextRevealed,
      },
      events: latest.events.map((item) =>
        item.id === eventId
          ? {
              ...item,
              version: result.newVersion,
              participants: item.participants.map((p) =>
                p.id === participantId ? { ...p, status: 'withdrawn' } : p
              ),
              exclusions: (item.exclusions ?? []).filter(
                (ex) => ex.giverId !== participantId && ex.receiverId !== participantId
              ),
            }
          : item
      ),
      withdrawalAuditLog: [result.auditRecord, ...latest.withdrawalAuditLog.slice(0, 29)],
      notifications: [...result.notifications, ...latest.notifications.slice(0, 49)],
      processedIdempotencyKeys: [
        idempotencyKey,
        ...latest.processedIdempotencyKeys.slice(0, 99),
      ],
      accountsByEmail: {
        ...latest.accountsByEmail,
        [activeEmail]: {
          ...activeAccount,
          activities: [
            {
              id: `act-${Date.now()}`,
              title: `Participant withdrew from "${ev.name}"`,
              description: result.auditRecord.summary,
              timestamp: 'Just now',
              category: 'event',
            },
            ...activeAccount.activities.slice(0, 9),
          ],
        },
      },
    };
    persistSharedState(nextShared);
    setShared(nextShared);
    return result;
  };

  const getEventAuditLog: DemoStoreContextValue['getEventAuditLog'] = (eventId) =>
    isCloudMode
      ? cloudAuditByEvent[eventId] ?? []
      : shared.withdrawalAuditLog.filter((a) => a.eventId === eventId);

  const getEventRevealedCount: DemoStoreContextValue['getEventRevealedCount'] = (
    eventId
  ) => (shared.revealedGiversByEvent[eventId] ?? []).length;

  const getMyNotifications: DemoStoreContextValue['getMyNotifications'] = () => {
    const myParticipantIds = new Set<string>();
    for (const ev of shared.events) {
      const me = findCurrentParticipant(ev, activeUser);
      if (me) myParticipantIds.add(me.id);
    }
    return shared.notifications.filter((n) =>
      myParticipantIds.has(n.recipientParticipantId)
    );
  };

  const updatePreferences = (next: GiftPreferences) => {
    updateActiveAccount((acc) => ({
      ...acc,
      preferences: next,
      activities: [
        {
          id: `act-${Date.now()}`,
          title: 'Gift preferences saved',
          description: 'Your categories, hobbies, and color notes have been updated.',
          timestamp: 'Just now',
          category: 'wishlist',
        },
        ...acc.activities.slice(0, 9),
      ],
    }));

    // Keep participant preference snapshot synced in events this user belongs to
    updateShared((prev) => ({
      ...prev,
      events: prev.events.map((ev) => ({
        ...ev,
        participants: ev.participants.map((p) =>
          normalizeEmail(p.email) === activeEmail
            ? { ...p, preferences: next, status: p.status === 'withdrawn' ? 'withdrawn' : 'preferences-set' }
            : p
        ),
      })),
    }));
  };

  const addWishlistItem = (item: Omit<WishlistItem, 'id'>) => {
    const newItem: WishlistItem = { ...item, id: `w-${Date.now()}` };
    updateActiveAccount((acc) => ({
      ...acc,
      wishlist: [newItem, ...acc.wishlist],
      activities: [
        {
          id: `act-${Date.now()}`,
          title: 'Wishlist item added',
          description: `Added "${item.title}" to your wishlist.`,
          timestamp: 'Just now',
          category: 'wishlist',
        },
        ...acc.activities.slice(0, 9),
      ],
    }));
  };

  const updateWishlistItem = (id: string, patch: Partial<WishlistItem>) => {
    updateActiveAccount((acc) => ({
      ...acc,
      wishlist: acc.wishlist.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    }));
  };

  const removeWishlistItem = (id: string) => {
    updateActiveAccount((acc) => ({
      ...acc,
      wishlist: acc.wishlist.filter((w) => w.id !== id),
    }));
  };

  const openAdventDay = (day: number) => {
    const door = INITIAL_ADVENT_DOORS.find((d) => d.day === day);
    if (!door || !door.unlockedByDemoDate) return;
    updateActiveAccount((acc) => {
      if (acc.openedAdventDays.includes(day)) return acc;
      return {
        ...acc,
        openedAdventDays: [...acc.openedAdventDays, day],
        activities: [
          {
            id: `act-${Date.now()}`,
            title: `Opened Advent Door #${day}`,
            description: `"${door.title}" — ${door.message}`,
            timestamp: 'Just now',
            category: 'advent',
          },
          ...acc.activities.slice(0, 9),
        ],
      };
    });
  };

  const resetDemoState = () => {
    persistSharedState(DEFAULT_SHARED_STATE);
    setShared(DEFAULT_SHARED_STATE);
    persistSessionEmail(DEFAULT_EMAIL);
    setSessionEmail(DEFAULT_EMAIL);
  };

  return (
    <DemoStoreContext.Provider
      value={{
        isCloudMode,
        isSignedInDemo,
        user: activeUser,
        events: isCloudMode ? cloudEvents : shared.events,
        cloudLoading,
        cloudError,
        refreshCloudEvents,
        createCloudEvent,
        joinCloudEventByCode,
        addCloudExclusion,
        runCloudMatching,
        fetchCloudAssignment,
        withdrawCloudParticipant,
        fetchCloudNotifications,
        fetchCloudPreferences,
        saveCloudPreferences,
        fetchCloudWishlist,
        saveCloudWishlist,
        preferences: activeAccount.preferences,
        wishlist: activeAccount.wishlist,
        openedAdventDays: activeAccount.openedAdventDays,
        activities: activeAccount.activities,
        withdrawalAuditLog: shared.withdrawalAuditLog,
        notifications: shared.notifications,
        processedIdempotencyKeys: shared.processedIdempotencyKeys,
        registerAccount,
        loginAccount,
        signInDemo,
        signOutDemo,
        updateUser,
        isHostOfEvent,
        getMyRoleInEvent,
        createDemoEvent,
        joinDemoEventByCode,
        addParticipant,
        removeParticipant,
        addExclusion,
        removeExclusion,
        runEventMatching,
        resetEventMatching,
        getMyAssignmentForEvent,
        markMyAssignmentRevealed,
        withdrawParticipant,
        getEventAuditLog,
        getEventRevealedCount,
        getMyNotifications,
        updatePreferences,
        addWishlistItem,
        updateWishlistItem,
        removeWishlistItem,
        openAdventDay,
        logActivity,
        resetDemoState,
      }}
    >
      {children}
    </DemoStoreContext.Provider>
  );
};

export function useDemoStore(): DemoStoreContextValue {
  const ctx = useContext(DemoStoreContext);
  if (!ctx) {
    throw new Error('useDemoStore must be used within DemoStoreProvider');
  }
  return ctx;
}
