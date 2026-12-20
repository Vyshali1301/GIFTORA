import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, MailOpen, Sparkles, UserPlus } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { AtmosphericBackdrop } from '../components/motion/AtmosphericBackdrop';
import { SceneTransition } from '../components/motion/SceneTransition';
import { useDemoStore } from '../context/DemoStoreContext';
import { JOINABLE_DEMO_CODES } from '../data/mockData';
import type { GiftEvent } from '../types/giftora';

export const JoinEventPage: React.FC = () => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [joinedEvent, setJoinedEvent] = useState<GiftEvent | null>(null);
  const { isCloudMode, joinDemoEventByCode, joinCloudEventByCode, events } = useDemoStore();
  const navigate = useNavigate();

  const normalized = code.trim().toUpperCase();
  const previewEvent = isCloudMode
    ? events.find((e) => e.inviteCode.toUpperCase() === normalized)
    : events.find((e) => e.inviteCode.toUpperCase() === normalized) ||
      JOINABLE_DEMO_CODES[normalized];
  const isEnvelopeOpen = Boolean(previewEvent || joinedEvent);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCloudMode) {
      setSubmitting(true);
      const res = await joinCloudEventByCode(code);
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error);
        setJoinedEvent(null);
        return;
      }
      setError('');
      setJoinedEvent(res.event);
      return;
    }

    const res = joinDemoEventByCode(code);
    if (!res.ok) {
      setError(res.error);
      setJoinedEvent(null);
      return;
    }
    setError('');
    setJoinedEvent(res.event);
  };

  return (
    <AppLayout>
      <SceneTransition className="mx-auto max-w-3xl space-y-6">
        <div className="space-y-2 text-center">
          <Badge tone="gold">
            <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Magical Invitation
          </Badge>
          <h1 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
            Join a Secret Santa Circle
          </h1>
          <p className="text-sm text-[#5C3E47]">
            Enter your invitation code below to break the wax seal and unveil your circle.
          </p>
        </div>

        <p className="text-center text-xs text-[#5C3E47]">
          Enter the unique invitation code shared by your circle host (e.g.{' '}
          <span className="font-mono font-semibold text-[#651D32]">GIFT-XXXXXX</span> or{' '}
          <span className="font-mono font-semibold text-[#651D32]">HEARTH26</span>).
        </p>

        {/* Central Animated Invitation Envelope Stage */}
        <div className="relative overflow-hidden rounded-3xl border border-[#D4B16A]/55 bg-gradient-to-br from-[#2b0d17] via-[#4d1628] to-[#651D32] p-6 sm:p-10 shadow-[0_24px_56px_-16px_rgba(43,13,23,0.5)]">
          <AtmosphericBackdrop variant="twilight" particleCount={14} />

          <div className="relative z-10 flex flex-col items-center">
            <div
              style={{ perspective: 900 }}
              className="relative w-full max-w-md pt-6 sm:pt-8"
            >
              {/* Sliding Parchment Letter Revealed When Code Matches */}
              <motion.div
                initial={false}
                animate={{
                  y: isEnvelopeOpen ? -8 : 16,
                  opacity: isEnvelopeOpen ? 1 : 0.3,
                  scale: isEnvelopeOpen ? 1 : 0.96,
                }}
                transition={{ type: 'spring', stiffness: 180, damping: 20 }}
                className="relative z-30 mx-auto w-[92%] rounded-2xl border-2 border-[#D4B16A]/70 bg-[#FFF8F0] p-5 text-center shadow-2xl space-y-2"
              >
                {joinedEvent ? (
                  <>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3f5239]">
                      <CheckCircle2 className="h-4 w-4 text-[#82977B]" aria-hidden="true" />
                      Welcome to the Circle
                    </div>
                    <h2 className="font-serif text-2xl font-bold text-[#651D32]">
                      {joinedEvent.name}
                    </h2>
                    <p className="text-xs text-[#5C3E47]">{joinedEvent.description}</p>
                    <div className="pt-2">
                      <Button size="sm" onClick={() => navigate(`/events/${joinedEvent.id}`)}>
                        Enter Command Centre
                      </Button>
                    </div>
                  </>
                ) : previewEvent ? (
                  <>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A51F38]">
                      Invitation Found · {previewEvent.inviteCode}
                    </p>
                    <h2 className="font-serif text-2xl font-bold text-[#651D32]">
                      {previewEvent.name}
                    </h2>
                    <p className="text-xs text-[#5C3E47] line-clamp-2">
                      {previewEvent.description}
                    </p>
                    <p className="text-xs font-semibold text-[#651D32] pt-1">
                      {previewEvent.currency} {previewEvent.budgetMin}–{previewEvent.budgetMax} · Exchange {previewEvent.exchangeDate}
                    </p>
                  </>
                ) : (
                  <p className="py-5 font-serif text-lg italic text-[#5C3E47]">
                    Enter a valid code to unseal your invitation…
                  </p>
                )}
              </motion.div>

              {/* Envelope Body (always cleanly below the opened parchment card) */}
              <div className="relative z-10 -mt-3 rounded-b-3xl rounded-t-md border-2 border-[#D4B16A]/65 bg-gradient-to-b from-[#7a1e36] to-[#54172b] px-6 pt-12 pb-6 shadow-2xl">
                {/* Decorative V-fold crease */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-14 overflow-hidden opacity-45"
                >
                  <div
                    className="h-full w-full bg-[#3b0f1d]"
                    style={{ clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
                  />
                </div>

                {/* Wax Seal Badge (positioned cleanly above label) */}
                <motion.div
                  initial={false}
                  animate={{
                    scale: isEnvelopeOpen ? 0.5 : 1,
                    opacity: isEnvelopeOpen ? 0 : 1,
                  }}
                  transition={{ duration: 0.25 }}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 z-20 flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#FFF8F0] bg-[#D4B16A] text-[#2D141C] shadow-lg"
                >
                  <Sparkles className="h-5 w-5" />
                </motion.div>

                <p className="relative z-10 text-center text-xs font-medium uppercase tracking-[0.2em] text-[#D4B16A]">
                  {isEnvelopeOpen ? 'Seal Broken · Ready to Join' : 'Sealed With Champagne Gold'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Code Entry Card */}
        <Card className="p-6 sm:p-8 space-y-5">
          <form onSubmit={handleJoin} className="space-y-4" noValidate>
            <div>
              <label htmlFor="invite-code" className="block text-sm font-medium text-[#651D32] mb-1.5">
                Invitation Code
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  id="invite-code"
                  type="text"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    setError('');
                    setJoinedEvent(null);
                  }}
                  placeholder={isCloudMode ? 'e.g., GIFT-ABC123' : 'e.g., VILLAGE26'}
                  className="flex-1 rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm font-mono uppercase tracking-[0.16em] focus:border-[#A51F38] focus:bg-white focus:outline-none"
                />
                <Button type="submit" disabled={submitting}>
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  {submitting ? 'Joining…' : 'Join Event'}
                </Button>
              </div>
            </div>

            {!isCloudMode && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C3E47]">
                <span>Example codes:</span>
                {['VILLAGE26', 'HEARTH26', 'NOEL2026'].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => {
                      setCode(sample);
                      setError('');
                      setJoinedEvent(null);
                    }}
                    className="rounded-lg border border-[#D99AA8]/50 bg-[#F3DDE1]/45 px-2.5 py-1 font-mono text-xs font-medium text-[#651D32] hover:bg-[#F3DDE1] cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            )}
          </form>

          <AnimatePresence>
            {error && (
              <motion.div
                key={error}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: [0, -6, 6, -4, 0] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
                role="alert"
                className="rounded-xl border border-[#A51F38]/40 bg-[#A51F38]/10 px-4 py-3 text-sm text-[#A51F38]"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
      </SceneTransition>
    </AppLayout>
  );
};
