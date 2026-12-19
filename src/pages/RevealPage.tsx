import React, { Suspense, lazy, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Gift, Lock, Search, Shuffle, Sparkles } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DemoBanner } from '../components/ui/DemoBanner';
import { useDemoStore } from '../context/DemoStoreContext';
import { WebGLBoundary, usePrefersReducedMotion } from '../components/three/WebGLBoundary';

const GiftRevealScene3D = lazy(() => import('../components/three/GiftRevealScene3D'));

export const RevealPage: React.FC = () => {
  const { events, getMyAssignmentForEvent } = useDemoStore();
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

  const selectedEvent = events.find((e) => e.id === selectedEventId) ?? events[0];
  const assignment = selectedEvent ? getMyAssignmentForEvent(selectedEvent.id) : { matched: false };

  const handleSelectEvent = (id: string) => {
    setSelectedEventId(id);
    setRevealed(false);
    setOpening(false);
    setSearchParams({ event: id });
  };

  const handleReveal = () => {
    if (!assignment.matched) return;
    setOpening(true);
    setTimeout(() => {
      setOpening(false);
      setRevealed(true);
    }, reducedMotion ? 250 : 1250);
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
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <Badge tone="gold">Scoped Local Demo Reveal</Badge>
            <h1 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
              Secret Santa Reveal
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
          message="This reveal reads only your assigned recipient from the generated local demo matching. Because assignments are stored in browser localStorage without a backend, this is NOT secure multi-user secrecy."
        />

        {/* Event Selector */}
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
          {!assignment.matched || !assignment.recipient ? (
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
                      navigate(
                        selectedEvent ? `/events/${selectedEvent.id}` : '/dashboard'
                      )
                    }
                  >
                    <Shuffle className="h-4 w-4" aria-hidden="true" />
                    Go to Event Matching
                  </Button>
                </div>
              </Card>
            </motion.div>
          ) : !revealed ? (
            <motion.div
              key="sealed"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.35 }}
            >
              <Card className="relative overflow-hidden border-[#D4B16A]/60 bg-gradient-to-b from-[#651D32] to-[#4c1425] p-8 text-center text-[#FFF8F0] sm:p-12">
                <div className="mx-auto max-w-lg space-y-6">
                  <WebGLBoundary fallback={giftFallback}>
                    <Suspense fallback={giftFallback}>
                      <GiftRevealScene3D opening={opening} reducedMotion={reducedMotion} />
                    </Suspense>
                  </WebGLBoundary>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4B16A]">
                      {selectedEvent?.name} · Local Demo Assignment Ready
                    </p>
                    <h2 className="font-serif text-3xl font-bold sm:text-4xl">
                      Your Sealed Gift Awaits
                    </h2>
                    <p className="text-sm leading-relaxed text-[#F3DDE1]/85">
                      Untie the champagne-gold ribbon to reveal the recipient assigned to{' '}
                      <strong>{assignment.currentParticipant?.name}</strong>.
                    </p>
                  </div>

                  <div className="pt-1">
                    <Button
                      variant="gold"
                      size="lg"
                      disabled={opening}
                      onClick={handleReveal}
                    >
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      {opening ? 'Opening Gift Box...' : 'Reveal My Recipient'}
                    </Button>
                  </div>

                  <p className="inline-flex items-center gap-1.5 text-xs text-[#F3DDE1]/70">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Other participants’ pairings are hidden from this view
                  </p>
                </div>
              </Card>
            </motion.div>
          ) : (
            <motion.div
              key="revealed"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="space-y-6"
            >
              <Card className="border-[#D4B16A]/60 p-7 sm:p-9 space-y-6">
                <div className="flex flex-col justify-between gap-4 border-b border-[#D99AA8]/30 pb-6 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#651D32] font-serif text-2xl font-bold text-[#D4B16A] ring-2 ring-[#D4B16A]/50">
                      {assignment.recipient.initials}
                    </div>
                    <div>
                      <Badge tone="pine">Your Matched Recipient (Local Demo)</Badge>
                      <h2 className="mt-1.5 font-serif text-3xl font-bold text-[#651D32]">
                        {assignment.recipient.name}
                      </h2>
                      <p className="text-xs text-[#5C3E47]">
                        {assignment.recipient.city ?? assignment.recipient.email} ·{' '}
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

                {assignment.recipient.bio && (
                  <p className="text-sm leading-relaxed text-[#5C3E47] italic">
                    “{assignment.recipient.bio}”
                  </p>
                )}

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="space-y-3 rounded-2xl bg-[#FFF8F0] p-5 border border-[#D99AA8]/30">
                    <h3 className="font-serif text-xl font-bold text-[#651D32]">
                      Preferences &amp; Clues
                    </h3>
                    {assignment.recipient.preferences ? (
                      <div className="space-y-2 text-sm text-[#5C3E47]">
                        <p>
                          <strong className="text-[#651D32]">Categories:</strong>{' '}
                          {assignment.recipient.preferences.favoriteCategories.join(', ')}
                        </p>
                        <p>
                          <strong className="text-[#651D32]">Hobbies:</strong>{' '}
                          {assignment.recipient.preferences.hobbies.join(', ')}
                        </p>
                        <p>
                          <strong className="text-[#651D32]">Colors:</strong>{' '}
                          {assignment.recipient.preferences.favoriteColors.join(', ')}
                        </p>
                        <p>
                          <strong className="text-[#651D32]">Loves:</strong>{' '}
                          {assignment.recipient.preferences.likes}
                        </p>
                        <p>
                          <strong className="text-[#651D32]">Avoid:</strong>{' '}
                          {assignment.recipient.preferences.dislikes}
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
                    {assignment.recipient.wishlistPreview &&
                    assignment.recipient.wishlistPreview.length > 0 ? (
                      <div className="space-y-3">
                        {assignment.recipient.wishlistPreview.map((item) => (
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
                        No wishlist items added yet — try the Gift Detective for ideas
                        matching this event’s budget.
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AppLayout>
  );
};
