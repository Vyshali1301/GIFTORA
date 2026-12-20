import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Gift, Lock, Search, Shuffle, Sparkles } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DemoBanner } from '../components/ui/DemoBanner';
import { AtmosphericBackdrop } from '../components/motion/AtmosphericBackdrop';
import { SceneTransition } from '../components/motion/SceneTransition';
import { useDemoStore } from '../context/DemoStoreContext';
import { WebGLBoundary, usePrefersReducedMotion } from '../components/three/WebGLBoundary';
import type { Participant } from '../types/giftora';

const GiftRevealScene3D = lazy(() => import('../components/three/GiftRevealScene3D'));

export const RevealPage: React.FC = () => {
  const {
    user,
    events,
    isCloudMode,
    getMyAssignmentForEvent,
    fetchCloudAssignment,
    markMyAssignmentRevealed,
  } = useDemoStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();

  const initialEventId =
    searchParams.get('event') ??
    events.find((e) => e.matchingStatus === 'matched')?.id ??
    events[0]?.id ??
    '';
  const [selectedEventId, setSelectedEventId] = useState(initialEventId);
  const [revealed, setRevealed] = useState(false);
  const [opening, setOpening] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [cloudRecipient, setCloudRecipient] = useState<Participant | null>(null);
  const [revealError, setRevealError] = useState('');
  const holdTimerRef = useRef<number | null>(null);

  const selectedEvent = events.find((e) => e.id === selectedEventId) ?? events[0];
  const localAssignment =
    !isCloudMode && selectedEvent
      ? getMyAssignmentForEvent(selectedEvent.id)
      : { matched: false as const };

  const isEventReadyToReveal = isCloudMode
    ? selectedEvent?.matchingStatus === 'matched'
    : localAssignment.matched && Boolean(localAssignment.recipient);

  const activeRecipient = isCloudMode ? cloudRecipient : localAssignment.recipient ?? null;
  const activeParticipantName = isCloudMode
    ? user.name
    : localAssignment.currentParticipant?.name;

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
    };
  }, []);

  const stopHold = () => {
    if (holdTimerRef.current) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (!opening) setHoldProgress(0);
  };

  const triggerOpen = async () => {
    if (!isEventReadyToReveal || opening || !selectedEvent) return;
    stopHold();
    setRevealError('');
    setHoldProgress(100);
    setOpening(true);

    if (isCloudMode) {
      const res = await fetchCloudAssignment(selectedEvent.id);
      if (!res.ok) {
        setOpening(false);
        setHoldProgress(0);
        setRevealError(res.error);
        return;
      }
      setCloudRecipient(res.recipient);
      setTimeout(() => {
        setOpening(false);
        setHoldProgress(0);
        setRevealed(true);
      }, reducedMotion ? 200 : 1000);
      return;
    }

    setTimeout(() => {
      setOpening(false);
      setHoldProgress(0);
      setRevealed(true);
      markMyAssignmentRevealed(selectedEvent.id);
    }, reducedMotion ? 250 : 1250);
  };

  const startHold = () => {
    if (!isEventReadyToReveal || opening) return;
    if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
    let pct = 0;
    holdTimerRef.current = window.setInterval(() => {
      pct += 8;
      if (pct >= 100) {
        void triggerOpen();
      } else {
        setHoldProgress(pct);
      }
    }, 40);
  };

  const handleSelectEvent = (id: string) => {
    setSelectedEventId(id);
    setRevealed(false);
    setOpening(false);
    setHoldProgress(0);
    setCloudRecipient(null);
    setRevealError('');
    setSearchParams({ event: id });
  };

  const giftFallback = (
    <motion.div
      animate={opening && !reducedMotion ? { scale: [1, 1.08, 0.95], rotate: [0, -4, 4, 0] } : {}}
      transition={{ duration: 0.7 }}
      className="mx-auto flex h-28 w-28 items-center justify-center rounded-full border-2 border-[#D4B16A] bg-[#A51F38] shadow-[0_0_36px_-4px_rgba(212,177,106,0.45)]"
    >
      <Gift className="h-12 w-12 text-[#D4B16A]" aria-hidden="true" />
    </motion.div>
  );

  return (
    <AppLayout>
      <SceneTransition className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <Badge tone="gold">Your Assigned Match</Badge>
            <h1 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
              Grand Gift Reveal
            </h1>
          </div>
          {selectedEvent && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/events/${selectedEvent.id}`)}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Return to Event
            </Button>
          )}
        </div>

        <DemoBanner
          title="Local Privacy Notice"
          message="This reveal reads only your assigned recipient from the generated local matching. Because assignments are stored in browser localStorage without a backend, this is NOT secure multi-user secrecy."
        />

        {events.length > 0 && (
          <Card className="p-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <label htmlFor="reveal-event-select" className="text-sm font-semibold text-[#651D32]">
              Select Event Circle
            </label>
            <select
              id="reveal-event-select"
              value={selectedEvent?.id ?? ''}
              onChange={(e) => handleSelectEvent(e.target.value)}
              className="rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2 text-sm text-[#2D141C] focus:border-[#A51F38] focus:bg-white focus:outline-none"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.name} ({ev.matchingStatus === 'matched' ? 'Matched' : 'Not matched yet'})
                </option>
              ))}
            </select>
          </Card>
        )}

        <AnimatePresence mode="wait">
          {!isEventReadyToReveal ? (
            <motion.div
              key="unmatched"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <Card className="p-9 sm:p-12 text-center space-y-5 border-dashed border-[#D4B16A]/70">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F3DDE1] text-[#A51F38]">
                  <Shuffle className="h-7 w-7" aria-hidden="true" />
                </div>
                <div className="space-y-2 max-w-md mx-auto">
                  <h2 className="font-serif text-3xl font-bold text-[#651D32]">
                    Matching Hasn’t Been Run Yet
                  </h2>
                  <p className="text-sm leading-relaxed text-[#5C3E47]">
                    No recipient is assigned for{' '}
                    <strong>{selectedEvent?.name ?? 'this event'}</strong> yet. Head to
                    Event Details to configure exclusions and run the Secret Santa
                    matching engine.
                  </p>
                </div>
                <div className="pt-1">
                  <Button
                    size="lg"
                    onClick={() =>
                      navigate(selectedEvent ? `/events/${selectedEvent.id}` : '/dashboard')
                    }
                  >
                    <Shuffle className="h-4 w-4" aria-hidden="true" />
                    Go to Event Matching
                  </Button>
                </div>
              </Card>
            </motion.div>
          ) : !revealed || !activeRecipient ? (
            <motion.div
              key="sealed"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.35 }}
            >
              <Card className="relative overflow-hidden border-[#D4B16A]/60 bg-gradient-to-b from-[#2b0d17] via-[#54172b] to-[#651D32] p-8 text-center text-[#FFF8F0] sm:p-12">
                <AtmosphericBackdrop variant="kingdom" particleCount={16} />
                <div className="relative z-10 mx-auto max-w-lg space-y-6">
                  <WebGLBoundary fallback={giftFallback}>
                    <Suspense fallback={giftFallback}>
                      <GiftRevealScene3D opening={opening} reducedMotion={reducedMotion} />
                    </Suspense>
                  </WebGLBoundary>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4B16A]">
                      {selectedEvent?.name} · Assignment Ready
                    </p>
                    <h2 className="font-serif text-3xl font-bold sm:text-4xl">
                      Your Sealed Gift Awaits
                    </h2>
                    <p className="text-sm leading-relaxed text-[#F3DDE1]/85">
                      Click or hold to untie the champagne-gold ribbon and reveal the
                      recipient assigned to{' '}
                      <strong>{activeParticipantName}</strong>.
                    </p>
                  </div>

                  {revealError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-[#F3DDE1]/40 bg-[#A51F38]/55 px-4 py-2.5 text-xs text-[#FFF8F0]"
                    >
                      {revealError}
                    </div>
                  )}

                  {/* Click-or-Hold Unwrap Progress Control */}
                  <div className="mx-auto max-w-xs space-y-2.5">
                    <Button
                      variant="gold"
                      size="lg"
                      fullWidth
                      disabled={opening}
                      onPointerDown={startHold}
                      onPointerUp={stopHold}
                      onPointerLeave={stopHold}
                      onClick={() => void triggerOpen()}
                    >
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      {opening ? 'Opening Gift Box…' : 'Reveal My Recipient'}
                    </Button>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                      <motion.div
                        animate={{ width: `${holdProgress}%` }}
                        transition={{ duration: 0.08 }}
                        className="h-full rounded-full bg-gradient-to-r from-[#D4B16A] to-[#FFF8F0]"
                      />
                    </div>
                  </div>

                  <p className="inline-flex items-center gap-1.5 text-xs text-[#F3DDE1]/70">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Other participants’ pairings stay hidden from this view
                  </p>
                </div>
              </Card>
            </motion.div>
          ) : (
            <motion.div
              key="revealed"
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 220, damping: 22 }}
              className="space-y-6"
            >
              <Card className="border-[#D4B16A]/70 p-7 sm:p-9 space-y-6 shadow-[0_24px_56px_-16px_rgba(212,177,106,0.35)]">
                <div className="flex flex-col justify-between gap-4 border-b border-[#D99AA8]/30 pb-6 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#651D32] to-[#A51F38] font-serif text-2xl font-bold text-[#D4B16A] ring-2 ring-[#D4B16A]/65 shadow-md">
                      {activeRecipient.initials}
                    </div>
                    <div>
                      <Badge tone="pine">Your Matched Recipient</Badge>
                      <h2 className="mt-1.5 font-serif text-3xl font-bold text-[#651D32]">
                        {activeRecipient.name}
                      </h2>
                      <p className="text-xs text-[#5C3E47]">
                        {activeRecipient.city || activeRecipient.email || 'Secret Recipient'} ·{' '}
                        {selectedEvent?.name}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setRevealed(false)}>
                      Re-seal Gift Box
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => navigate(`/gift-detective?event=${selectedEvent?.id}`)}
                    >
                      <Search className="h-4 w-4" aria-hidden="true" />
                      Find Gift Ideas
                    </Button>
                  </div>
                </div>

                {activeRecipient.bio && (
                  <p className="text-sm leading-relaxed text-[#5C3E47] italic">
                    “{activeRecipient.bio}”
                  </p>
                )}

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="space-y-3 rounded-2xl bg-[#FFF8F0] p-5 border border-[#D99AA8]/30">
                    <h3 className="font-serif text-xl font-bold text-[#651D32]">
                      Preferences &amp; Clues
                    </h3>
                    {activeRecipient.preferences ? (
                      <div className="space-y-2 text-sm text-[#5C3E47]">
                        <p>
                          <strong className="text-[#651D32]">Categories:</strong>{' '}
                          {activeRecipient.preferences.favoriteCategories.join(', ')}
                        </p>
                        <p>
                          <strong className="text-[#651D32]">Hobbies:</strong>{' '}
                          {activeRecipient.preferences.hobbies.join(', ')}
                        </p>
                        <p>
                          <strong className="text-[#651D32]">Colors:</strong>{' '}
                          {activeRecipient.preferences.favoriteColors.join(', ')}
                        </p>
                        <p>
                          <strong className="text-[#651D32]">Loves:</strong>{' '}
                          {activeRecipient.preferences.likes}
                        </p>
                        <p>
                          <strong className="text-[#651D32]">Avoid:</strong>{' '}
                          {activeRecipient.preferences.dislikes}
                        </p>
                      </div>
                    ) : (
                      <p className="text-sm text-[#5C3E47]">
                        This participant hasn’t shared detailed gift preferences yet.
                      </p>
                    )}
                  </div>

                  <div className="space-y-3 rounded-2xl bg-[#FFF8F0] p-5 border border-[#D99AA8]/30">
                    <h3 className="font-serif text-xl font-bold text-[#651D32]">
                      Wishlist Preview
                    </h3>
                    {activeRecipient.wishlistPreview &&
                    activeRecipient.wishlistPreview.length > 0 ? (
                      <div className="space-y-3">
                        {activeRecipient.wishlistPreview.map((item) => (
                          <div
                            key={item.id}
                            className="rounded-xl border border-[#D99AA8]/35 bg-white p-3.5"
                          >
                            <div className="flex items-center justify-between text-xs text-[#A51F38] font-medium">
                              <span>{item.category}</span>
                              <span>{item.priceEstimate}</span>
                            </div>
                            <p className="mt-1 font-semibold text-sm text-[#651D32]">
                              {item.title}
                            </p>
                            <p className="mt-0.5 text-xs text-[#5C3E47]">{item.note}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-[#5C3E47]">
                        No wishlist items added yet — try Gift Detective for ideas matching
                        this event’s budget.
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </SceneTransition>
    </AppLayout>
  );
};
