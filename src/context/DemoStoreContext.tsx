import React, { createContext, useContext, useEffect, useState } from 'react';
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
  WishlistItem,
} from '../types/giftora';
import { generateSecretSantaMatching } from '../utils/matchingEngine';

interface DemoStoreState {
  isSignedInDemo: boolean;
  user: DemoUser;
  events: GiftEvent[];
  preferences: GiftPreferences;
  wishlist: WishlistItem[];
  openedAdventDays: number[];
  activities: ActivityItem[];
  /**
   * Local-only demo assignment storage: eventId -> { giverId -> receiverId }.
   * Intentionally NOT exposed directly via UI or context value.
   */
  localAssignmentsByEvent: Record<string, Record<string, string>>;
}

interface ScopedAssignmentResult {
  matched: boolean;
  currentParticipant?: Participant;
  recipient?: Participant;
  matchedAt?: string;
}

interface DemoStoreContextValue extends Omit<DemoStoreState, 'localAssignmentsByEvent'> {
  signInDemo: (email?: string, name?: string) => void;
  signOutDemo: () => void;
  updateUser: (patch: Partial<DemoUser>) => void;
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
  updatePreferences: (next: GiftPreferences) => void;
  addWishlistItem: (item: Omit<WishlistItem, 'id'>) => void;
  updateWishlistItem: (id: string, patch: Partial<WishlistItem>) => void;
  removeWishlistItem: (id: string) => void;
  openAdventDay: (day: number) => void;
  logActivity: (item: Omit<ActivityItem, 'id' | 'timestamp'>) => void;
  resetDemoState: () => void;
}

const STORAGE_KEY = 'giftora_phase1_demo_v1';

const DEFAULT_STATE: DemoStoreState = {
  isSignedInDemo: true,
  user: INITIAL_DEMO_USER,
  events: INITIAL_EVENTS,
  preferences: INITIAL_PREFERENCES,
  wishlist: INITIAL_WISHLIST,
  openedAdventDays: [1, 2, 3],
  activities: INITIAL_ACTIVITY,
  localAssignmentsByEvent: {},
};

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'GF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function findCurrentParticipant(event: GiftEvent, user: DemoUser): Participant | undefined {
  const emailLower = user.email.trim().toLowerCase();
  const byEmail = event.participants.find(
    (p) => p.email.trim().toLowerCase() === emailLower
  );
  if (byEmail) return byEmail;

  const byName = event.participants.find(
    (p) => p.name.trim().toLowerCase() === user.name.trim().toLowerCase()
  );
  if (byName) return byName;

  return event.participants.find((p) => p.role === 'host') ?? event.participants[0];
}

function loadInitialState(): DemoStoreState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<DemoStoreState>;
    return {
      isSignedInDemo: parsed.isSignedInDemo ?? DEFAULT_STATE.isSignedInDemo,
      user: parsed.user ?? DEFAULT_STATE.user,
      events:
        Array.isArray(parsed.events) && parsed.events.length > 0
          ? parsed.events
          : DEFAULT_STATE.events,
      preferences: parsed.preferences ?? DEFAULT_STATE.preferences,
      wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : DEFAULT_STATE.wishlist,
      openedAdventDays: Array.isArray(parsed.openedAdventDays)
        ? parsed.openedAdventDays
        : DEFAULT_STATE.openedAdventDays,
      activities: Array.isArray(parsed.activities)
        ? parsed.activities
        : DEFAULT_STATE.activities,
      localAssignmentsByEvent:
        parsed.localAssignmentsByEvent &&
        typeof parsed.localAssignmentsByEvent === 'object'
          ? parsed.localAssignmentsByEvent
          : {},
    };
  } catch {
    return DEFAULT_STATE;
  }
}

const DemoStoreContext = createContext<DemoStoreContextValue | null>(null);

export const DemoStoreProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<DemoStoreState>(loadInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in demo mode
    }
  }, [state]);

  const logActivity = (item: Omit<ActivityItem, 'id' | 'timestamp'>) => {
    setState((prev) => ({
      ...prev,
      activities: [
        {
          ...item,
          id: `act-${Date.now()}`,
          timestamp: 'Just now',
        },
        ...prev.activities.slice(0, 9),
      ],
    }));
  };

  const signInDemo = (email?: string, name?: string) => {
    setState((prev) => ({
      ...prev,
      isSignedInDemo: true,
      user: {
        ...prev.user,
        email: email?.trim() || prev.user.email,
        name: name?.trim() || prev.user.name,
        initials: makeInitials(name?.trim() || prev.user.name),
      },
    }));
  };

  const signOutDemo = () => {
    setState((prev) => ({ ...prev, isSignedInDemo: false }));
  };

  const updateUser = (patch: Partial<DemoUser>) => {
    setState((prev) => {
      const nextName = patch.name ?? prev.user.name;
      return {
        ...prev,
        user: {
          ...prev.user,
          ...patch,
          initials: makeInitials(nextName),
        },
      };
    });
  };

  const createDemoEvent: DemoStoreContextValue['createDemoEvent'] = (input) => {
    const code = `GIFT${Math.floor(100 + Math.random() * 900)}`;
    const newEvent: GiftEvent = {
      ...input,
      id: `demo-event-${Date.now()}`,
      inviteCode: code,
      status: 'upcoming',
      exclusions: [],
      matchingStatus: 'not-run',
      participants: [
        {
          id: `host-${Date.now()}`,
          name: state.user.name,
          email: state.user.email,
          initials: state.user.initials,
          status: 'preferences-set',
          role: 'host',
          note: 'Event organizer (local demo)',
        },
      ],
    };

    setState((prev) => ({
      ...prev,
      events: [newEvent, ...prev.events],
      activities: [
        {
          id: `act-${Date.now()}`,
          title: `Created "${newEvent.name}"`,
          description: `Demo event added locally with invite code ${code}.`,
          timestamp: 'Just now',
          category: 'event',
        },
        ...prev.activities.slice(0, 9),
      ],
    }));

    return newEvent;
  };

  const joinDemoEventByCode: DemoStoreContextValue['joinDemoEventByCode'] = (code) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      return { ok: false, error: 'Please enter an invitation code.' };
    }

    const existing = state.events.find((e) => e.inviteCode.toUpperCase() === normalized);
    if (existing) {
      return { ok: true, event: existing };
    }

    const template = JOINABLE_DEMO_CODES[normalized];
    if (!template) {
      return {
        ok: false,
        error: `No demo event found for "${normalized}". Try VILLAGE26, HEARTH26, or NOEL2026.`,
      };
    }

    const joinedEvent: GiftEvent = {
      ...template,
      exclusions: template.exclusions ?? [],
      matchingStatus: template.matchingStatus ?? 'not-run',
      participants: [
        ...template.participants,
        {
          id: `me-${Date.now()}`,
          name: state.user.name,
          email: state.user.email,
          initials: state.user.initials,
          status: 'joined',
          role: 'member',
        },
      ],
    };

    setState((prev) => ({
      ...prev,
      events: [joinedEvent, ...prev.events],
      activities: [
        {
          id: `act-${Date.now()}`,
          title: `Joined "${joinedEvent.name}"`,
          description: `Joined using demo code ${normalized}.`,
          timestamp: 'Just now',
          category: 'event',
        },
        ...prev.activities.slice(0, 9),
      ],
    }));

    return { ok: true, event: joinedEvent };
  };

  const addParticipant: DemoStoreContextValue['addParticipant'] = (
    eventId,
    participant
  ) => {
    setState((prev) => ({
      ...prev,
      events: prev.events.map((ev) => {
        if (ev.id !== eventId) return ev;
        const newPerson: Participant = {
          ...participant,
          id: `p-${Date.now()}`,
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
    setState((prev) => ({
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

    const ev = state.events.find((e) => e.id === eventId);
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

    setState((prev) => ({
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
    setState((prev) => ({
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
    const ev = state.events.find((e) => e.id === eventId);
    if (!ev) {
      return {
        ok: false,
        reason: 'insufficient-participants',
        error: 'Event not found.',
      };
    }

    const result = generateSecretSantaMatching(ev.participants, ev.exclusions ?? []);
    if (!result.ok) {
      return result;
    }

    const matchedAt = new Date().toLocaleString();
    setState((prev) => ({
      ...prev,
      localAssignmentsByEvent: {
        ...prev.localAssignmentsByEvent,
        [eventId]: result.assignments,
      },
      events: prev.events.map((item) =>
        item.id === eventId
          ? { ...item, matchingStatus: 'matched', matchedAt }
          : item
      ),
      activities: [
        {
          id: `act-${Date.now()}`,
          title: `Matched "${ev.name}"`,
          description: `Local demo matching completed for ${ev.participants.length} participants. Assignments remain hidden.`,
          timestamp: 'Just now',
          category: 'event',
        },
        ...prev.activities.slice(0, 9),
      ],
    }));

    return result;
  };

  const resetEventMatching: DemoStoreContextValue['resetEventMatching'] = (eventId) => {
    const ev = state.events.find((e) => e.id === eventId);
    setState((prev) => {
      const nextAssignments = { ...prev.localAssignmentsByEvent };
      delete nextAssignments[eventId];
      return {
        ...prev,
        localAssignmentsByEvent: nextAssignments,
        events: prev.events.map((item) =>
          item.id === eventId
            ? { ...item, matchingStatus: 'not-run', matchedAt: undefined }
            : item
        ),
        activities: ev
          ? [
              {
                id: `act-${Date.now()}`,
                title: `Reset matching for "${ev.name}"`,
                description: 'Cleared local demo assignments for this circle.',
                timestamp: 'Just now',
                category: 'event',
              },
              ...prev.activities.slice(0, 9),
            ]
          : prev.activities,
      };
    });
  };

  const getMyAssignmentForEvent: DemoStoreContextValue['getMyAssignmentForEvent'] = (
    eventId
  ) => {
    const ev = state.events.find((e) => e.id === eventId);
    if (!ev) return { matched: false };

    const eventMap = state.localAssignmentsByEvent[eventId];
    if (!eventMap) return { matched: false };

    const me = findCurrentParticipant(ev, state.user);
    if (!me) return { matched: false };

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

  const updatePreferences = (next: GiftPreferences) => {
    setState((prev) => ({
      ...prev,
      preferences: next,
      activities: [
        {
          id: `act-${Date.now()}`,
          title: 'Gift preferences saved',
          description: 'Updated categories, hobbies, and color notes in local demo state.',
          timestamp: 'Just now',
          category: 'wishlist',
        },
        ...prev.activities.slice(0, 9),
      ],
    }));
  };

  const addWishlistItem = (item: Omit<WishlistItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      wishlist: [{ ...item, id: `w-${Date.now()}` }, ...prev.wishlist],
      activities: [
        {
          id: `act-${Date.now()}`,
          title: 'Wishlist item added',
          description: `Added "${item.title}" to your local demo wishlist.`,
          timestamp: 'Just now',
          category: 'wishlist',
        },
        ...prev.activities.slice(0, 9),
      ],
    }));
  };

  const updateWishlistItem = (id: string, patch: Partial<WishlistItem>) => {
    setState((prev) => ({
      ...prev,
      wishlist: prev.wishlist.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    }));
  };

  const removeWishlistItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      wishlist: prev.wishlist.filter((w) => w.id !== id),
    }));
  };

  const openAdventDay = (day: number) => {
    const door = INITIAL_ADVENT_DOORS.find((d) => d.day === day);
    if (!door || !door.unlockedByDemoDate) return;
    setState((prev) => {
      if (prev.openedAdventDays.includes(day)) return prev;
      return {
        ...prev,
        openedAdventDays: [...prev.openedAdventDays, day],
        activities: [
          {
            id: `act-${Date.now()}`,
            title: `Opened Advent Door #${day}`,
            description: `"${door.title}" — ${door.message}`,
            timestamp: 'Just now',
            category: 'advent',
          },
          ...prev.activities.slice(0, 9),
        ],
      };
    });
  };

  const resetDemoState = () => {
    setState(DEFAULT_STATE);
  };

  const { localAssignmentsByEvent: _omitAssignments, ...publicState } = state;

  return (
    <DemoStoreContext.Provider
      value={{
        ...publicState,
        signInDemo,
        signOutDemo,
        updateUser,
        createDemoEvent,
        joinDemoEventByCode,
        addParticipant,
        removeParticipant,
        addExclusion,
        removeExclusion,
        runEventMatching,
        resetEventMatching,
        getMyAssignmentForEvent,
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
