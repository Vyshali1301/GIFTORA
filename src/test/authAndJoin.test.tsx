import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { DemoStoreProvider, useDemoStore } from '../context/DemoStoreContext';

const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <DemoStoreProvider>{children}</DemoStoreProvider>
);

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

describe('Account Isolation, Auth, Host/Participant Roles & Event Joining', () => {
  beforeEach(() => {
    const localMem = createMemoryStorage();
    const sessionMem = createMemoryStorage();
    Object.defineProperty(window, 'localStorage', { value: localMem, configurable: true });
    Object.defineProperty(window, 'sessionStorage', { value: sessionMem, configurable: true });
  });

  it('registers two distinct accounts, isolates wishlists/profiles, and verifies passwords', () => {
    const { result } = renderHook(() => useDemoStore(), { wrapper });

    // Register User A
    act(() => {
      const regA = result.current.registerAccount('Alice North', 'alice@example.com', 'SecretA1!');
      expect(regA.ok).toBe(true);
    });
    expect(result.current.user.email).toBe('alice@example.com');
    expect(result.current.wishlist).toHaveLength(0);

    // Add wishlist item for User A
    act(() => {
      result.current.addWishlistItem({
        title: 'Alice Cashmere Scarf',
        category: 'Cozy Home',
        priceEstimate: '$45',
        priority: 'high',
        note: 'Burgundy',
      });
    });
    expect(result.current.wishlist.map((w) => w.title)).toContain('Alice Cashmere Scarf');

    // Duplicate registration rejected
    act(() => {
      const dup = result.current.registerAccount('Alice Copy', 'ALICE@example.com', 'Another1!');
      expect(dup.ok).toBe(false);
    });

    // Register User B
    act(() => {
      const regB = result.current.registerAccount('Bob Winter', 'bob@example.com', 'SecretB2!');
      expect(regB.ok).toBe(true);
    });
    expect(result.current.user.email).toBe('bob@example.com');
    // User B MUST NOT see User A's wishlist!
    expect(result.current.wishlist).toHaveLength(0);

    // Wrong password rejected for User A
    act(() => {
      const badLogin = result.current.loginAccount('alice@example.com', 'WrongPass!');
      expect(badLogin.ok).toBe(false);
    });
    // Still signed in as Bob!
    expect(result.current.user.email).toBe('bob@example.com');

    // Valid login restores User A's own wishlist intact
    act(() => {
      const goodLogin = result.current.loginAccount('alice@example.com', 'SecretA1!');
      expect(goodLogin.ok).toBe(true);
    });
    expect(result.current.user.email).toBe('alice@example.com');
    expect(result.current.wishlist.map((w) => w.title)).toEqual(['Alice Cashmere Scarf']);
  });

  it('creates an event as host, joins cleanly with a different user, enforces role separation, and rejects duplicates/invalid codes', () => {
    const { result } = renderHook(() => useDemoStore(), { wrapper });

    // User A registers and creates an event
    let createdCode = '';
    let createdId = '';
    act(() => {
      result.current.registerAccount('Alice Host', 'host@example.com', 'HostPass1!');
    });
    act(() => {
      const ev = result.current.createDemoEvent({
        name: 'Fireside Friends Swap',
        description: 'Holiday exchange across friends.',
        eventDate: '2026-12-23',
        exchangeDate: '2026-12-24',
        budgetMin: 20,
        budgetMax: 40,
        currency: 'USD',
        deliveryMode: 'in-person',
        participantLimit: 2,
        exchangePreferences: 'Wrapped gifts',
        exclusionRules: 'None',
      });
      createdCode = ev.inviteCode;
      createdId = ev.id;
    });

    const hostEv = result.current.events.find((e) => e.id === createdId)!;
    expect(result.current.isHostOfEvent(hostEv)).toBe(true);
    expect(result.current.getMyRoleInEvent(hostEv)).toBe('host');

    // Switch to User B
    act(() => {
      result.current.registerAccount('Bob Guest', 'guest@example.com', 'GuestPass1!');
    });

    // Invalid code rejected
    act(() => {
      const invalid = result.current.joinDemoEventByCode('NOPE-999');
      expect(invalid.ok).toBe(false);
    });

    // User B joins using host's code with whitespace & lowercase
    act(() => {
      const joined = result.current.joinDemoEventByCode(`  ${createdCode.toLowerCase()}  `);
      expect(joined.ok).toBe(true);
    });

    // Verify User B ACTUALLY appears in participants and is NOT host
    const afterJoin = result.current.events.find((e) => e.id === createdId)!;
    expect(afterJoin.participants.map((p) => p.email)).toEqual([
      'host@example.com',
      'guest@example.com',
    ]);
    expect(result.current.isHostOfEvent(afterJoin)).toBe(false);
    expect(result.current.getMyRoleInEvent(afterJoin)).toBe('member');

    // Duplicate join rejected
    act(() => {
      const dupJoin = result.current.joinDemoEventByCode(createdCode);
      expect(dupJoin.ok).toBe(false);
    });

    // Full event (limit=2) rejects User C
    act(() => {
      result.current.registerAccount('Cara Third', 'third@example.com', 'ThirdPass1!');
    });
    act(() => {
      const fullJoin = result.current.joinDemoEventByCode(createdCode);
      expect(fullJoin.ok).toBe(false);
      if (!fullJoin.ok) expect(fullJoin.error).toMatch(/limit/i);
    });
  });

  it('rejects joining an event after matching is already sealed', () => {
    const { result } = renderHook(() => useDemoStore(), { wrapper });

    let code = '';
    let eventId = '';
    act(() => {
      result.current.registerAccount('Host One', 'h1@example.com', 'PassOne1!');
    });
    act(() => {
      const ev = result.current.createDemoEvent({
        name: 'Sealed Circle',
        description: 'Already matched circle.',
        eventDate: '2026-12-23',
        exchangeDate: '2026-12-24',
        budgetMin: 20,
        budgetMax: 40,
        currency: 'USD',
        deliveryMode: 'in-person',
        participantLimit: 10,
        exchangePreferences: 'None',
        exclusionRules: 'None',
      });
      code = ev.inviteCode;
      eventId = ev.id;
    });
    act(() => {
      result.current.addParticipant(eventId, {
        name: 'Guest Two',
        email: 'g2@example.com',
        status: 'joined',
      });
    });
    act(() => {
      const matchRes = result.current.runEventMatching(eventId);
      expect(matchRes.ok).toBe(true);
    });

    // Late User C tries to join after matching is sealed
    act(() => {
      result.current.registerAccount('Late User', 'late@example.com', 'LatePass1!');
    });
    act(() => {
      const lateJoin = result.current.joinDemoEventByCode(code);
      expect(lateJoin.ok).toBe(false);
      if (!lateJoin.ok) expect(lateJoin.error).toMatch(/sealed/i);
    });
  });

  it('keeps independent sessionEmail per browser tab in sessionStorage', () => {
    // Seed both accounts in shared localStorage
    const firstMount = renderHook(() => useDemoStore(), { wrapper });
    act(() => {
      firstMount.result.current.registerAccount('Tab A', 'taba@example.com', 'TabAPass1!');
    });
    act(() => {
      firstMount.result.current.registerAccount('Tab B', 'tabb@example.com', 'TabBPass1!');
    });
    firstMount.unmount();

    // Simulate Tab 1 holding sessionStorage = taba@example.com
    window.sessionStorage.setItem('giftora_tab_session_email', 'taba@example.com');
    const tab1 = renderHook(() => useDemoStore(), { wrapper });
    expect(tab1.result.current.user.email).toBe('taba@example.com');
    expect(tab1.result.current.user.name).toBe('Tab A');
  });
});
