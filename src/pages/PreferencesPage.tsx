import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Heart, Loader2, Palette, Plus, Sparkles, X } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { AtmosphericBackdrop } from '../components/motion/AtmosphericBackdrop';
import { SceneTransition } from '../components/motion/SceneTransition';
import { useDemoStore } from '../context/DemoStoreContext';
import type { GiftPreferences } from '../types/giftora';

const EMPTY_PREFERENCES: GiftPreferences = {
  favoriteCategories: [],
  favoriteColors: [],
  hobbies: [],
  favoriteBrands: [],
  likes: '',
  dislikes: '',
  dietaryNotes: '',
};

const CATEGORY_OPTIONS = [
  'Books & Stationery',
  'Artisan Tea & Coffee',
  'Cozy Home',
  'Gourmet Treats',
  'Design Objects',
  'Skincare & Wellness',
  'Music & Vinyl',
  'Outdoor & Travel',
];

const COLOR_OPTIONS: { name: string; swatch: string }[] = [
  { name: 'Burgundy', swatch: '#651D32' },
  { name: 'Warm Ivory', swatch: '#FFF8F0' },
  { name: 'Champagne Gold', swatch: '#D4B16A' },
  { name: 'Forest Sage', swatch: '#82977B' },
  { name: 'Dusty Rose', swatch: '#D99AA8' },
  { name: 'Midnight Navy', swatch: '#1E2D4C' },
  { name: 'Charcoal', swatch: '#3A3A3D' },
];

export const PreferencesPage: React.FC = () => {
  const {
    isCloudMode,
    events,
    cloudLoading,
    cloudError,
    preferences,
    updatePreferences,
    fetchCloudPreferences,
    saveCloudPreferences,
  } = useDemoStore();
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [cloudDrafts, setCloudDrafts] = useState<Record<string, GiftPreferences>>({});
  const [loadingPrefs, setLoadingPrefs] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [localForm, setLocalForm] = useState(preferences);
  const [hobbyInput, setHobbyInput] = useState('');
  const [brandInput, setBrandInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [savedEventName, setSavedEventName] = useState<string>('');
  const [error, setError] = useState<string>('');
  const prefsRequestSeqRef = useRef(0);

  useEffect(() => {
    if (!isCloudMode) return;
    if (events.length === 0) {
      if (selectedEventId) setSelectedEventId('');
      return;
    }
    const stillExists = events.some((ev) => ev.id === selectedEventId);
    if (!stillExists) {
      setSelectedEventId(events[0].id);
    }
  }, [isCloudMode, events, selectedEventId]);

  useEffect(() => {
    if (!isCloudMode || !selectedEventId) {
      setLoadingPrefs(false);
      setLoadError('');
      return;
    }

    const requestId = ++prefsRequestSeqRef.current;
    let cancelled = false;
    setLoadingPrefs(true);
    setLoadError('');

    void fetchCloudPreferences(selectedEventId).then((res) => {
      if (cancelled || requestId !== prefsRequestSeqRef.current) return;
      setLoadingPrefs(false);
      if (!res.ok) {
        setLoadError(res.error);
        return;
      }
      const p = res.preferences;
      const hydrated: GiftPreferences = p
        ? {
            favoriteCategories: Array.isArray(p.favoriteCategories) ? p.favoriteCategories : [],
            favoriteColors: Array.isArray(p.favoriteColors) ? p.favoriteColors : [],
            hobbies: Array.isArray(p.hobbies) ? p.hobbies : [],
            favoriteBrands: Array.isArray(p.favoriteBrands) ? p.favoriteBrands : [],
            likes: typeof p.likes === 'string' ? p.likes : '',
            dislikes: typeof p.dislikes === 'string' ? p.dislikes : '',
            dietaryNotes: typeof p.dietaryNotes === 'string' ? p.dietaryNotes : '',
          }
        : EMPTY_PREFERENCES;
      setCloudDrafts((prev) => ({ ...prev, [selectedEventId]: hydrated }));
    });

    return () => {
      cancelled = true;
    };
  }, [isCloudMode, selectedEventId, fetchCloudPreferences]);

  const activeCloudEvent = isCloudMode
    ? events.find((ev) => ev.id === selectedEventId) ?? null
    : null;

  const form: GiftPreferences = isCloudMode
    ? (selectedEventId && cloudDrafts[selectedEventId]) || EMPTY_PREFERENCES
    : localForm;

  const setForm = (
    updater: GiftPreferences | ((prev: GiftPreferences) => GiftPreferences)
  ) => {
    if (isCloudMode) {
      if (!selectedEventId) return;
      setCloudDrafts((prev) => {
        const current = prev[selectedEventId] ?? EMPTY_PREFERENCES;
        const next = typeof updater === 'function' ? updater(current) : updater;
        return { ...prev, [selectedEventId]: next };
      });
    } else {
      setLocalForm((prev) => (typeof updater === 'function' ? updater(prev) : updater));
    }
  };

  // Live Taste Profile Completeness Meter
  const scoreParts = [
    form.favoriteCategories.length > 0 ? 25 : 0,
    form.favoriteColors.length > 0 ? 15 : 0,
    form.hobbies.length > 0 ? 20 : 0,
    form.likes.trim().length > 0 ? 20 : 0,
    form.dislikes.trim().length > 0 ? 10 : 0,
    form.dietaryNotes.trim().length > 0 || form.favoriteBrands.length > 0 ? 10 : 0,
  ];
  const completeness = scoreParts.reduce((a, b) => a + b, 0);

  const toggleItem = (field: 'favoriteCategories' | 'favoriteColors', value: string) => {
    setSaved(false);
    setError('');
    setForm((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((x) => x !== value) : [...prev[field], value],
      };
    });
  };

  const addTag = (field: 'hobbies' | 'favoriteBrands', value: string, clear: () => void) => {
    const trimmed = value.trim();
    if (!trimmed || form[field].includes(trimmed)) return;
    setSaved(false);
    setError('');
    setForm((prev) => ({ ...prev, [field]: [...prev[field], trimmed] }));
    clear();
  };

  const removeTag = (field: 'hobbies' | 'favoriteBrands', value: string) => {
    setSaved(false);
    setError('');
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].filter((x) => x !== value),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaved(false);

    if (!isCloudMode) {
      updatePreferences(form);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      return;
    }

    if (!selectedEventId) {
      setError('Please select an event before saving your preferences.');
      return;
    }

    setSaving(true);
    const result = await saveCloudPreferences(selectedEventId, form);
    setSaving(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSavedEventName(activeCloudEvent?.name ?? 'your event');
    setSaved(true);
    setTimeout(() => setSaved(false), 4000);
  };

  return (
    <AppLayout>
      <SceneTransition className="mx-auto max-w-4xl space-y-6">
        {/* Gift Preference Atelier Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-[#D4B16A]/50 bg-gradient-to-br from-[#2b0d17] via-[#54172b] to-[#651D32] p-6 sm:p-8 text-[#FFF8F0] shadow-[0_20px_48px_-16px_rgba(43,13,23,0.45)]">
          <AtmosphericBackdrop variant="twilight" particleCount={12} />

          <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#D4B16A]">
                <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                Gift Preference Atelier
              </p>
              <h1 className="font-serif text-3xl font-bold sm:text-4xl">
                Gift Preferences
              </h1>
              <p className="text-sm text-[#F3DDE1]/85 max-w-xl">
                Curate the textures, palettes, and rituals that guide your Secret Santa.
              </p>
            </div>

            {/* Live Completeness Meter */}
            <div className="w-full sm:w-56 rounded-2xl border border-[#F3DDE1]/20 bg-[#240a13]/55 p-3.5 backdrop-blur-xs space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#F3DDE1]/85">Clue Completeness</span>
                <strong className="text-[#D4B16A]">{completeness}%</strong>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                <motion.div
                  initial={false}
                  animate={{ width: `${completeness}%` }}
                  transition={{ type: 'spring', stiffness: 220, damping: 26 }}
                  className="h-full rounded-full bg-gradient-to-r from-[#D99AA8] via-[#D4B16A] to-[#FFF8F0]"
                />
              </div>
            </div>
          </div>
        </section>

        {isCloudMode && (
          <Card className="p-5 sm:p-6 space-y-3 border-[#D4B16A]/45">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex-1 space-y-1.5">
                <label
                  htmlFor="pref-event-select"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#651D32]"
                >
                  Target Event
                </label>
                {cloudLoading ? (
                  <p className="inline-flex items-center gap-2 text-sm text-[#5C3E47]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#A51F38]" aria-hidden="true" />
                    Loading your events...
                  </p>
                ) : events.length === 0 ? (
                  <p className="text-sm text-[#5C3E47]">
                    No events found yet. Create or join a Secret Santa event to save preferences for it.
                  </p>
                ) : (
                  <select
                    id="pref-event-select"
                    value={selectedEventId}
                    onChange={(e) => {
                      setSelectedEventId(e.target.value);
                      setSaved(false);
                      setError('');
                    }}
                    className="w-full sm:max-w-md rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3.5 py-2.5 text-sm text-[#651D32] focus:border-[#A51F38] focus:bg-white focus:outline-none"
                  >
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.name} ({ev.inviteCode})
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <p className="text-xs text-[#5C3E47] sm:max-w-xs sm:text-right">
                Preferences are securely saved per event and restored whenever you return.
              </p>
            </div>
            {loadingPrefs && (
              <p className="inline-flex items-center gap-2 text-xs text-[#5C3E47]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#A51F38]" aria-hidden="true" />
                Loading saved preferences...
              </p>
            )}
            {(cloudError || loadError) && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-[#A51F38]/35 bg-[#A51F38]/10 px-3.5 py-2 text-xs text-[#A51F38]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {loadError || cloudError}
              </div>
            )}
          </Card>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          {/* Group 1: Categories & Swatch Colors */}
          <Card className="p-6 sm:p-7 space-y-6">
            <div className="border-b border-[#D99AA8]/30 pb-3">
              <h2 className="font-serif text-2xl font-bold text-[#651D32]">
                1. Categories &amp; Color Palette
              </h2>
              <p className="mt-1 text-sm text-[#5C3E47]">
                Select the gift themes and tones you naturally gravitate toward.
              </p>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5C3E47]">
                Favorite Categories ({form.favoriteCategories.length})
              </p>
              <div className="flex flex-wrap gap-2.5">
                {CATEGORY_OPTIONS.map((cat) => {
                  const selected = form.favoriteCategories.includes(cat);
                  return (
                    <motion.button
                      key={cat}
                      type="button"
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.94 }}
                      onClick={() => toggleItem('favoriteCategories', cat)}
                      className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#A51F38] bg-[#A51F38] text-[#FFF8F0] shadow-xs'
                          : 'border-[#D99AA8]/60 bg-[#FFF8F0] text-[#651D32] hover:bg-[#F3DDE1]/60'
                      }`}
                    >
                      {cat}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5C3E47]">
                Favorite Colors ({form.favoriteColors.length})
              </p>
              <div className="flex flex-wrap gap-2.5">
                {COLOR_OPTIONS.map(({ name, swatch }) => {
                  const selected = form.favoriteColors.includes(name);
                  return (
                    <motion.button
                      key={name}
                      type="button"
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.94 }}
                      onClick={() => toggleItem('favoriteColors', name)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#651D32] bg-[#651D32] text-[#D4B16A] shadow-xs'
                          : 'border-[#D99AA8]/60 bg-[#FFF8F0] text-[#651D32] hover:bg-[#F3DDE1]/60'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        style={{ backgroundColor: swatch }}
                        className="h-3.5 w-3.5 rounded-full border border-black/15"
                      />
                      {name}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </Card>

          {/* Group 2: Hobbies & Brands */}
          <Card className="p-6 sm:p-7 space-y-5">
            <div className="border-b border-[#D99AA8]/30 pb-3">
              <h2 className="font-serif text-2xl font-bold text-[#651D32]">
                2. Hobbies &amp; Favorite Makers
              </h2>
              <p className="mt-1 text-sm text-[#5C3E47]">
                Share weekend rituals, creative pastimes, or trusted brands.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-3">
                <label htmlFor="hobby-input" className="block text-sm font-semibold text-[#651D32]">
                  Hobbies &amp; Interests
                </label>
                <div className="flex gap-2">
                  <input
                    id="hobby-input"
                    type="text"
                    value={hobbyInput}
                    onChange={(e) => setHobbyInput(e.target.value)}
                    placeholder="Add a hobby..."
                    className="flex-1 rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3.5 py-2 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => addTag('hobbies', hobbyInput, () => setHobbyInput(''))}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <AnimatePresence initial={false}>
                    {form.hobbies.map((h) => (
                      <motion.span
                        key={h}
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#F3DDE1] px-3 py-1 text-xs font-medium text-[#651D32]"
                      >
                        {h}
                        <button
                          type="button"
                          aria-label={`Remove ${h}`}
                          onClick={() => removeTag('hobbies', h)}
                          className="hover:text-[#A51F38] cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </motion.span>
                    ))}
                  </AnimatePresence>
                </div>
              </div>

              <div className="space-y-3">
                <label htmlFor="brand-input" className="block text-sm font-semibold text-[#651D32]">
                  Favorite Makers &amp; Brands (Optional)
                </label>
                <div className="flex gap-2">
                  <input
                    id="brand-input"
                    type="text"
                    value={brandInput}
                    onChange={(e) => setBrandInput(e.target.value)}
                    placeholder="Add a brand..."
                    className="flex-1 rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3.5 py-2 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => addTag('favoriteBrands', brandInput, () => setBrandInput(''))}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <AnimatePresence initial={false}>
                    {form.favoriteBrands.map((b) => (
                      <motion.span
                        key={b}
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#D4B16A]/25 px-3 py-1 text-xs font-medium text-[#651D32]"
                      >
                        {b}
                        <button
                          type="button"
                          aria-label={`Remove ${b}`}
                          onClick={() => removeTag('favoriteBrands', b)}
                          className="hover:text-[#A51F38] cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </motion.span>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </Card>

          {/* Group 3: Gift Notes & Dietary */}
          <Card className="p-6 sm:p-7 space-y-5">
            <div className="border-b border-[#D99AA8]/30 pb-3">
              <h2 className="font-serif text-2xl font-bold text-[#651D32]">
                3. Gift Notes &amp; Dietary Details
              </h2>
              <p className="mt-1 text-sm text-[#5C3E47]">
                Help your Secret Santa choose with confidence.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label htmlFor="pref-likes" className="block text-sm font-medium text-[#651D32] mb-1.5">
                  Things I Love Receiving
                </label>
                <textarea
                  id="pref-likes"
                  rows={3}
                  value={form.likes}
                  onChange={(e) => setForm({ ...form, likes: e.target.value })}
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm leading-relaxed focus:border-[#A51F38] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="pref-dislikes" className="block text-sm font-medium text-[#651D32] mb-1.5">
                  Things to Avoid
                </label>
                <textarea
                  id="pref-dislikes"
                  rows={3}
                  value={form.dislikes}
                  onChange={(e) => setForm({ ...form, dislikes: e.target.value })}
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm leading-relaxed focus:border-[#A51F38] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="pref-dietary" className="block text-sm font-medium text-[#651D32] mb-1.5">
                Dietary &amp; Allergy Notes (Optional)
              </label>
              <input
                id="pref-dietary"
                type="text"
                value={form.dietaryNotes}
                onChange={(e) => setForm({ ...form, dietaryNotes: e.target.value })}
                className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
              />
            </div>
          </Card>

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-[#A51F38]/40 bg-[#A51F38]/10 px-4 py-3 text-sm text-[#A51F38]"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4">
            <Button
              type="submit"
              size="lg"
              disabled={saving || (isCloudMode && (cloudLoading || loadingPrefs || !selectedEventId))}
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Heart className="h-4 w-4" aria-hidden="true" />
              )}
              {saving ? 'Saving Preferences...' : 'Save Preferences'}
            </Button>
            <AnimatePresence>
              {saved && (
                <motion.span
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#82977B]/45 bg-[#82977B]/15 px-3.5 py-1.5 text-sm font-medium text-[#3f5239]"
                >
                  <CheckCircle2 className="h-4 w-4 text-[#82977B]" aria-hidden="true" />
                  {isCloudMode
                    ? `Saved to "${savedEventName}"`
                    : 'Saved to your browser'}
                </motion.span>
              )}
            </AnimatePresence>
            <span className="ml-auto hidden sm:inline-flex items-center gap-1 text-xs text-[#5C3E47]">
              <Sparkles className="h-3.5 w-3.5 text-[#D4B16A]" aria-hidden="true" />
              {isCloudMode
                ? 'Synced with your account for this event'
                : 'Stored locally in this browser'}
            </span>
          </div>
        </form>
      </SceneTransition>
    </AppLayout>
  );
};
