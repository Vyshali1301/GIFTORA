import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  CloudUpload,
  Edit2,
  Gift,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { AtmosphericBackdrop } from '../components/motion/AtmosphericBackdrop';
import { InteractiveSpotlightCard } from '../components/motion/InteractiveSpotlightCard';
import { SceneTransition } from '../components/motion/SceneTransition';
import { useDemoStore } from '../context/DemoStoreContext';
import type { WishlistItem, WishlistPriority } from '../types/giftora';

export const WishlistPage: React.FC = () => {
  const {
    isCloudMode,
    events,
    cloudLoading,
    cloudError,
    wishlist: localWishlist,
    addWishlistItem,
    updateWishlistItem,
    removeWishlistItem,
    fetchCloudWishlist,
    saveCloudWishlist,
  } = useDemoStore();
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [cloudItemsByEvent, setCloudItemsByEvent] = useState<Record<string, WishlistItem[]>>({});
  const [dirtyEvents, setDirtyEvents] = useState<Record<string, boolean>>({});
  const [loadingWishlist, setLoadingWishlist] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedEventName, setSavedEventName] = useState('');
  const [cloudSaveError, setCloudSaveError] = useState('');
  const wishlistRequestSeqRef = useRef(0);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Books & Stationery');
  const [priceEstimate, setPriceEstimate] = useState('$30');
  const [priority, setPriority] = useState<WishlistPriority>('medium');
  const [note, setNote] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');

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
      setLoadingWishlist(false);
      setLoadError('');
      return;
    }

    const requestId = ++wishlistRequestSeqRef.current;
    let cancelled = false;
    setLoadingWishlist(true);
    setLoadError('');

    void fetchCloudWishlist(selectedEventId).then((res) => {
      if (cancelled || requestId !== wishlistRequestSeqRef.current) return;
      setLoadingWishlist(false);
      if (!res.ok) {
        setLoadError(res.error);
        return;
      }
      setCloudItemsByEvent((prev) => ({ ...prev, [selectedEventId]: res.items }));
      setDirtyEvents((prev) => ({ ...prev, [selectedEventId]: false }));
    });

    return () => {
      cancelled = true;
    };
  }, [isCloudMode, selectedEventId, fetchCloudWishlist]);

  const activeCloudEvent = isCloudMode
    ? events.find((ev) => ev.id === selectedEventId) ?? null
    : null;

  const wishlist: WishlistItem[] = isCloudMode
    ? (selectedEventId && cloudItemsByEvent[selectedEventId]) || []
    : localWishlist;

  const isDirty = isCloudMode && Boolean(selectedEventId && dirtyEvents[selectedEventId]);

  const highCount = wishlist.filter((w) => w.priority === 'high').length;

  const setCloudList = (nextItems: WishlistItem[]) => {
    if (!selectedEventId) return;
    setCloudItemsByEvent((prev) => ({ ...prev, [selectedEventId]: nextItems }));
    setDirtyEvents((prev) => ({ ...prev, [selectedEventId]: true }));
    setSavedEventName('');
    setCloudSaveError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isCloudMode && !selectedEventId) {
      setError('Please select an event before adding a wish.');
      return;
    }
    if (!title.trim()) {
      setError('Please enter a gift title.');
      return;
    }
    setError('');
    if (editingId) {
      if (isCloudMode) {
        setCloudList(
          wishlist.map((w) =>
            w.id === editingId
              ? {
                  ...w,
                  title: title.trim(),
                  category,
                  priceEstimate: priceEstimate.trim() || '$25',
                  priority,
                  note: note.trim(),
                }
              : w
          )
        );
      } else {
        updateWishlistItem(editingId, {
          title: title.trim(),
          category,
          priceEstimate: priceEstimate.trim() || '$25',
          priority,
          note: note.trim(),
        });
      }
      setEditingId(null);
    } else if (isCloudMode) {
      const newItem: WishlistItem = {
        id: `w-${Date.now()}`,
        title: title.trim(),
        category,
        priceEstimate: priceEstimate.trim() || '$25',
        priority,
        note: note.trim(),
      };
      setCloudList([newItem, ...wishlist]);
    } else {
      addWishlistItem({
        title: title.trim(),
        category,
        priceEstimate: priceEstimate.trim() || '$25',
        priority,
        note: note.trim(),
      });
    }
    setTitle('');
    setNote('');
  };

  const handleDeleteItem = (id: string) => {
    if (isCloudMode) {
      setCloudList(wishlist.filter((w) => w.id !== id));
      if (editingId === id) {
        setEditingId(null);
        setTitle('');
        setNote('');
      }
      return;
    }
    removeWishlistItem(id);
  };

  const handleSaveCloudWishlist = async () => {
    setCloudSaveError('');
    setSavedEventName('');
    if (!selectedEventId) {
      setCloudSaveError('Please select an event before saving your wishlist.');
      return;
    }

    setSaving(true);
    const result = await saveCloudWishlist(selectedEventId, wishlist);
    setSaving(false);

    if (!result.ok) {
      setCloudSaveError(result.error);
      return;
    }

    setDirtyEvents((prev) => ({ ...prev, [selectedEventId]: false }));
    setSavedEventName(activeCloudEvent?.name ?? 'your event');
    setTimeout(() => setSavedEventName(''), 4000);
  };

  const startEdit = (id: string) => {
    const item = wishlist.find((w) => w.id === id);
    if (!item) return;
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setPriceEstimate(item.priceEstimate);
    setPriority(item.priority);
    setNote(item.note);
  };

  return (
    <AppLayout>
      <SceneTransition className="space-y-6">
        {/* Collector's Gift Shelf Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-[#D4B16A]/50 bg-gradient-to-br from-[#2b0d17] via-[#54172b] to-[#651D32] p-6 sm:p-8 text-[#FFF8F0] shadow-[0_20px_48px_-16px_rgba(43,13,23,0.45)]">
          <AtmosphericBackdrop variant="kingdom" particleCount={12} />
          <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#D4B16A]">
                <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                Collector’s Gift Shelf
              </p>
              <h1 className="font-serif text-3xl font-bold sm:text-4xl">
                My Christmas Wishlist
              </h1>
              <p className="text-sm text-[#F3DDE1]/85 max-w-xl">
                Arrange the keepsakes and thoughtful gifts you’d love to unwrap this season.
              </p>
            </div>
            <div className="flex gap-3">
              <div className="rounded-2xl border border-[#D4B16A]/45 bg-[#240a13]/55 px-4 py-2 text-center">
                <p className="font-serif text-2xl font-bold text-[#D4B16A] leading-none">
                  {wishlist.length}
                </p>
                <p className="mt-1 text-[10px] uppercase tracking-wider text-[#F3DDE1]/80">
                  Saved Wishes
                </p>
              </div>
              <div className="rounded-2xl border border-[#D99AA8]/40 bg-[#240a13]/55 px-4 py-2 text-center">
                <p className="font-serif text-2xl font-bold text-[#FFF8F0] leading-none">
                  {highCount}
                </p>
                <p className="mt-1 text-[10px] uppercase tracking-wider text-[#F3DDE1]/80">
                  Most Wished
                </p>
              </div>
            </div>
          </div>
        </section>

        {isCloudMode && (
          <Card className="p-5 sm:p-6 space-y-3 border-[#D4B16A]/45">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex-1 space-y-1.5">
                <label
                  htmlFor="wish-event-select"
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
                    No events found yet. Create or join a Secret Santa event to save a wishlist for it.
                  </p>
                ) : (
                  <select
                    id="wish-event-select"
                    value={selectedEventId}
                    onChange={(e) => {
                      setSelectedEventId(e.target.value);
                      setEditingId(null);
                      setTitle('');
                      setNote('');
                      setError('');
                      setCloudSaveError('');
                      setSavedEventName('');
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

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  onClick={handleSaveCloudWishlist}
                  disabled={saving || cloudLoading || loadingWishlist || !selectedEventId}
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <CloudUpload className="h-4 w-4" aria-hidden="true" />
                  )}
                  {saving ? 'Saving Wishlist...' : 'Save Wishlist to Event'}
                </Button>
                {isDirty && !saving && (
                  <span className="text-xs font-medium text-[#A51F38]">Unsaved changes</span>
                )}
                {savedEventName && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#82977B]/45 bg-[#82977B]/15 px-3 py-1 text-xs font-medium text-[#3f5239]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#82977B]" aria-hidden="true" />
                    Saved to &ldquo;{savedEventName}&rdquo;
                  </span>
                )}
              </div>
            </div>

            {loadingWishlist ? (
              <p className="inline-flex items-center gap-2 text-xs text-[#5C3E47]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#A51F38]" aria-hidden="true" />
                Loading saved wishlist...
              </p>
            ) : (
              <p className="text-xs text-[#5C3E47]">
                Wishlists are securely saved per event and restored whenever you return.
              </p>
            )}

            {(cloudError || loadError || cloudSaveError) && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-[#A51F38]/35 bg-[#A51F38]/10 px-3.5 py-2 text-xs text-[#A51F38]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {cloudSaveError || loadError || cloudError}
              </div>
            )}
          </Card>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Add / Edit Keepsake Form */}
          <Card className="lg:col-span-4 p-6 h-fit space-y-4 lg:sticky lg:top-24">
            <h2 className="font-serif text-xl font-bold text-[#651D32]">
              {editingId ? 'Edit Keepsake' : 'Add a Wish'}
            </h2>
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#A51F38]/40 bg-[#A51F38]/10 px-3 py-2 text-xs text-[#A51F38]"
              >
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
              <div>
                <label htmlFor="wish-title" className="block text-xs font-medium text-[#651D32] mb-1">
                  Gift Title *
                </label>
                <input
                  id="wish-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Linen-bound poetry journal"
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3.5 py-2 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-3">
                <div>
                  <label htmlFor="wish-cat" className="block text-xs font-medium text-[#651D32] mb-1">
                    Category
                  </label>
                  <select
                    id="wish-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3 py-2 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                  >
                    <option>Books &amp; Stationery</option>
                    <option>Cozy Home</option>
                    <option>Artisan Tea &amp; Coffee</option>
                    <option>Gourmet Treats</option>
                    <option>Design Objects</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="wish-price" className="block text-xs font-medium text-[#651D32] mb-1">
                      Est. Price
                    </label>
                    <input
                      id="wish-price"
                      type="text"
                      value={priceEstimate}
                      onChange={(e) => setPriceEstimate(e.target.value)}
                      className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3.5 py-2 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="wish-priority" className="block text-xs font-medium text-[#651D32] mb-1">
                      Priority
                    </label>
                    <select
                      id="wish-priority"
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as WishlistPriority)}
                      className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3 py-2 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                    >
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="wish-note" className="block text-xs font-medium text-[#651D32] mb-1">
                  Helpful Note
                </label>
                <textarea
                  id="wish-note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Color, size, or scent preference..."
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3.5 py-2 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex gap-2">
                <Button type="submit" fullWidth>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  {editingId ? 'Save Changes' : 'Add to Wishlist'}
                </Button>
                {editingId && (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setEditingId(null);
                      setTitle('');
                      setNote('');
                    }}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </Card>

          {/* Interactive Collector's Keepsake Shelf */}
          <div className="lg:col-span-8">
            {wishlist.length === 0 ? (
              <Card className="p-12 text-center space-y-2 border-dashed">
                <Gift className="mx-auto h-9 w-9 text-[#D99AA8]" aria-hidden="true" />
                <p className="font-serif text-xl font-bold text-[#651D32]">
                  Your gift shelf is empty
                </p>
                <p className="text-sm text-[#5C3E47]">
                  Add a few thoughtful wishes to help your Secret Santa.
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <AnimatePresence initial={false}>
                  {wishlist.map((item) => {
                    const ribbonClass =
                      item.priority === 'high'
                        ? 'from-[#A51F38] to-[#651D32]'
                        : item.priority === 'medium'
                        ? 'from-[#D4B16A] to-[#b89249]'
                        : 'from-[#82977B] to-[#5d7057]';
                    return (
                      <motion.div
                        key={item.id}
                        layout
                        initial={{ opacity: 0, scale: 0.94, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.92 }}
                        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
                      >
                        <InteractiveSpotlightCard className="h-full flex flex-col justify-between">
                          {/* Tactile Top Ribbon Accent */}
                          <div className={`h-1.5 w-full bg-gradient-to-r ${ribbonClass}`} />

                          <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <Badge
                                  tone={
                                    item.priority === 'high'
                                      ? 'cherry'
                                      : item.priority === 'medium'
                                      ? 'gold'
                                      : 'pine'
                                  }
                                >
                                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                                  {item.priority}
                                </Badge>
                                <span className="font-serif text-lg font-bold text-[#651D32]">
                                  {item.priceEstimate}
                                </span>
                              </div>
                              <p className="text-xs font-medium text-[#5C3E47]">{item.category}</p>
                              <h3 className="font-serif text-xl font-bold text-[#651D32] leading-snug">
                                {item.title}
                              </h3>
                              {item.note && (
                                <p className="text-xs leading-relaxed text-[#5C3E47]">
                                  {item.note}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center justify-end gap-1.5 border-t border-[#D99AA8]/25 pt-3">
                              <button
                                type="button"
                                aria-label={`Edit ${item.title}`}
                                onClick={() => startEdit(item.id)}
                                className="rounded-lg p-2 text-[#651D32] hover:bg-[#F3DDE1]/65 cursor-pointer"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete ${item.title}`}
                                onClick={() => handleDeleteItem(item.id)}
                                className="rounded-lg p-2 text-[#5C3E47] hover:bg-[#F3DDE1]/65 hover:text-[#A51F38] cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </InteractiveSpotlightCard>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </SceneTransition>
    </AppLayout>
  );
};
