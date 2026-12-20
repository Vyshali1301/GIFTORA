import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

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
  getMyPreferences: vi.fn(),
  saveMyPreferences: vi.fn(),
  getMyWishlist: vi.fn(),
  saveMyWishlist: vi.fn(),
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

import { DemoStoreProvider } from '../context/DemoStoreContext';
import { PreferencesPage } from '../pages/PreferencesPage';
import { WishlistPage } from '../pages/WishlistPage';
import { ParticipantsPage } from '../pages/ParticipantsPage';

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

function makeEventDetail(id: string, name: string, inviteCode: string) {
  return {
    event: {
      id,
      name,
      description: 'Cloud event',
      eventDate: '2026-12-23',
      exchangeDate: '2026-12-24',
      budgetMin: 20,
      budgetMax: 50,
      currency: 'USD',
      deliveryMode: 'in-person',
      participantLimit: 10,
      activeMemberCount: 2,
      inviteCode,
      organizerId: 'sub-host',
      matchingStatus: 'not-run',
      version: 1,
    },
    participants: [
      { id: 'sub-host', name: 'Alice Host', role: 'host' as const, status: 'joined' },
      { id: 'sub-bob', name: 'Bob Member', role: 'member' as const, status: 'joined' },
    ],
    exclusions: [],
    auditLog: [],
  };
}

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function renderWithStore(ui: React.ReactElement, route: string) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <DemoStoreProvider>{ui}</DemoStoreProvider>
    </MemoryRouter>
  );
}

describe('Phase 3 Final Fix 2 — Frontend Cloud Persistence & Participants Guard', () => {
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
      events: [
        { eventId: 'ev-1', role: 'host', status: 'joined' },
        { eventId: 'ev-2', role: 'member', status: 'joined' },
      ],
    });
    mockApi.getEvent.mockImplementation(async (eventId: string) =>
      eventId === 'ev-1'
        ? makeEventDetail('ev-1', 'Family Circle', 'GIFT-FAM001')
        : makeEventDetail('ev-2', 'Office Exchange', 'GIFT-OFF002')
    );
    mockApi.getMyPreferences.mockResolvedValue({ preferences: null, updatedAt: null });
    mockApi.saveMyPreferences.mockResolvedValue({ ok: true });
    mockApi.getMyWishlist.mockResolvedValue({ items: [], updatedAt: null });
    mockApi.saveMyWishlist.mockResolvedValue({ ok: true });
  });

  it('hydrates PreferencesPage from GET preferences, removes write-only warning, and saves to selected event', async () => {
    mockApi.getMyPreferences.mockImplementation(async (eventId: string) =>
      eventId === 'ev-1'
        ? {
            preferences: {
              favoriteCategories: ['Cozy Home'],
              favoriteColors: ['Burgundy'],
              hobbies: ['Reading'],
              favoriteBrands: [],
              likes: 'Beeswax candles',
              dislikes: 'Loud colors',
              dietaryNotes: 'No nuts',
            },
            updatedAt: '2026-12-20T09:00:00.000Z',
          }
        : { preferences: null, updatedAt: null }
    );

    renderWithStore(<PreferencesPage />, '/preferences');

    const select = (await screen.findByLabelText(/Target Event/i)) as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe('ev-1'));

    expect(await screen.findByDisplayValue('Beeswax candles')).toBeInTheDocument();
    expect(screen.queryByText(/not yet available/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/write-only/i)).not.toBeInTheDocument();

    fireEvent.change(select, { target: { value: 'ev-2' } });
    await waitFor(() => {
      expect(mockApi.getMyPreferences).toHaveBeenCalledWith('ev-2');
      expect((screen.getByLabelText(/Things I Love Receiving/i) as HTMLTextAreaElement).value).toBe('');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Books & Stationery' }));
    fireEvent.change(screen.getByLabelText(/Things I Love Receiving/i), {
      target: { value: 'Hardcover essays' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Preferences/i }));

    await waitFor(() => {
      expect(mockApi.saveMyPreferences).toHaveBeenCalledWith(
        'ev-2',
        expect.objectContaining({
          favoriteCategories: ['Books & Stationery'],
          likes: 'Hardcover essays',
        })
      );
    });
    expect(await screen.findByText(/Saved to "Office Exchange"/i)).toBeInTheDocument();
  }, 15000);

  it('prevents stale GET preferences response from overwriting newly selected event', async () => {
    const ev1Deferred = createDeferred<{ preferences: Record<string, unknown> | null; updatedAt: string | null }>();
    mockApi.getMyPreferences.mockImplementation((eventId: string) => {
      if (eventId === 'ev-1') return ev1Deferred.promise;
      return Promise.resolve({
        preferences: {
          favoriteCategories: [],
          favoriteColors: [],
          hobbies: [],
          favoriteBrands: [],
          likes: 'Office Gift Idea',
          dislikes: '',
          dietaryNotes: '',
        },
        updatedAt: '2026-12-20T09:10:00.000Z',
      });
    });

    renderWithStore(<PreferencesPage />, '/preferences');
    const select = (await screen.findByLabelText(/Target Event/i)) as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe('ev-1'));

    fireEvent.change(select, { target: { value: 'ev-2' } });
    expect(await screen.findByDisplayValue('Office Gift Idea')).toBeInTheDocument();

    // Now resolve the older ev-1 request — it MUST NOT overwrite ev-2
    await act(async () => {
      ev1Deferred.resolve({
        preferences: {
          favoriteCategories: [],
          favoriteColors: [],
          hobbies: [],
          favoriteBrands: [],
          likes: 'STALE FAMILY PREF',
          dislikes: '',
          dietaryNotes: '',
        },
        updatedAt: '2026-12-20T08:00:00.000Z',
      });
    });

    expect(screen.getByDisplayValue('Office Gift Idea')).toBeInTheDocument();
    expect(screen.queryByDisplayValue('STALE FAMILY PREF')).not.toBeInTheDocument();
  });

  it('shows GET error on PreferencesPage and disables save when events list is empty', async () => {
    mockApi.getMyPreferences.mockRejectedValue(new Error('Failed to load preferences'));
    const { unmount } = renderWithStore(<PreferencesPage />, '/preferences');
    expect(await screen.findByText(/Failed to load preferences/i, {}, { timeout: 3000 })).toBeInTheDocument();
    unmount();

    mockApi.listEvents.mockResolvedValueOnce({ events: [] });
    renderWithStore(<PreferencesPage />, '/preferences');
    expect(await screen.findByText(/No events found yet/i, {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Save Preferences/i })).toBeDisabled();
  });

  it('hydrates WishlistPage from GET wishlist, removes write-only warning, switches events, and saves', async () => {
    mockApi.getMyWishlist.mockImplementation(async (eventId: string) =>
      eventId === 'ev-1'
        ? {
            items: [
              {
                id: 'w-saved-1',
                title: 'Loaded Ceramic Mug',
                category: 'Cozy Home',
                priceEstimate: '$28',
                priority: 'high',
                note: 'Warm ivory',
              },
            ],
            updatedAt: '2026-12-20T09:05:00.000Z',
          }
        : { items: [], updatedAt: null }
    );

    renderWithStore(<WishlistPage />, '/wishlist');
    const select = (await screen.findByLabelText(/Target Event/i)) as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe('ev-1'));

    expect(await screen.findByText('Loaded Ceramic Mug')).toBeInTheDocument();
    expect(screen.queryByText(/not yet available/i)).not.toBeInTheDocument();

    fireEvent.change(select, { target: { value: 'ev-2' } });
    await waitFor(() => {
      expect(mockApi.getMyWishlist).toHaveBeenCalledWith('ev-2');
      expect(screen.queryByText('Loaded Ceramic Mug')).not.toBeInTheDocument();
      expect(screen.getByText(/Your gift shelf is empty/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Gift Title/i), {
      target: { value: 'Cashmere Scarf' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Add to Wishlist/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save Wishlist to Event/i }));

    await waitFor(() => {
      expect(mockApi.saveMyWishlist).toHaveBeenCalledWith('ev-2', [
        expect.objectContaining({ title: 'Cashmere Scarf' }),
      ]);
    });
    expect(await screen.findByText(/Saved to “Office Exchange”/i)).toBeInTheDocument();
  });

  it('prevents stale GET wishlist response from overwriting newly selected event and shows GET errors', async () => {
    const ev1Deferred = createDeferred<{ items: Array<Record<string, unknown>>; updatedAt: string | null }>();
    mockApi.getMyWishlist.mockImplementation((eventId: string) => {
      if (eventId === 'ev-1') return ev1Deferred.promise;
      return Promise.resolve({
        items: [
          {
            id: 'w-ev2',
            title: 'Fresh Office Wish',
            category: 'Books & Stationery',
            priceEstimate: '$25',
            priority: 'medium',
            note: '',
          },
        ],
        updatedAt: '2026-12-20T09:20:00.000Z',
      });
    });

    const { unmount } = renderWithStore(<WishlistPage />, '/wishlist');
    const select = (await screen.findByLabelText(/Target Event/i)) as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe('ev-1'));

    fireEvent.change(select, { target: { value: 'ev-2' } });
    expect(await screen.findByText('Fresh Office Wish')).toBeInTheDocument();

    await act(async () => {
      ev1Deferred.resolve({
        items: [
          {
            id: 'w-stale',
            title: 'STALE FAMILY WISH',
            category: 'Cozy Home',
            priceEstimate: '$40',
            priority: 'high',
            note: '',
          },
        ],
        updatedAt: '2026-12-20T08:00:00.000Z',
      });
    });

    expect(screen.getByText('Fresh Office Wish')).toBeInTheDocument();
    expect(screen.queryByText('STALE FAMILY WISH')).not.toBeInTheDocument();
    unmount();

    mockApi.getMyWishlist.mockRejectedValueOnce(new Error('Failed to load wishlist'));
    renderWithStore(<WishlistPage />, '/wishlist');
    expect(await screen.findByText(/Failed to load wishlist/i)).toBeInTheDocument();
  });

  it('guards ParticipantsPage in cloud mode and preserves add/remove in local demo mode', async () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/events/ev-1/participants']}>
        <DemoStoreProvider>
          <Routes>
            <Route path="/events/:eventId/participants" element={<ParticipantsPage />} />
          </Routes>
        </DemoStoreProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Invite via Code/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Add to Circle/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Remove Bob Member/i })).not.toBeInTheDocument();
    expect(screen.getByText(/Manage Withdrawal in Event Details/i)).toBeInTheDocument();
    unmount();

    window.sessionStorage.clear();
    window.localStorage.clear();
    mockAwsConfig.configured = false;
    render(
      <MemoryRouter initialEntries={['/events/winter-hearth-2026/participants']}>
        <DemoStoreProvider>
          <Routes>
            <Route path="/events/:eventId/participants" element={<ParticipantsPage />} />
          </Routes>
        </DemoStoreProvider>
      </MemoryRouter>
    );

    expect(await screen.findByRole('button', { name: /Add to Circle/i })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Oliver Grant' } });
    fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'oliver@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: /Add to Circle/i }));
    expect(await screen.findByText('Oliver Grant')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Remove Oliver Grant/i })).toBeInTheDocument();
  });
});
