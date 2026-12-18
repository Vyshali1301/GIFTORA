import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Gift, Lock, Search, Sparkles } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DemoBanner } from '../components/ui/DemoBanner';
import { DEMO_REVEAL_RECIPIENT } from '../data/mockData';

export const RevealPage: React.FC = () => {
  const [revealed, setRevealed] = useState(false);
  const [opening, setOpening] = useState(false);
  const navigate = useNavigate();

  const handleReveal = () => {
    setOpening(true);
    setTimeout(() => {
      setOpening(false);
      setRevealed(true);
    }, 850);
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <Badge tone="gold">Visual Preview Only</Badge>
            <h1 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
              Secret Santa Reveal
            </h1>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/events/winter-hearth-2026')}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Return to Event
          </Button>
        </div>

        <DemoBanner
          title="Demo Recipient Preview (No Live Matching)"
          message="Secret Santa matching is not active in Phase 1. Below is an explicitly labelled sample recipient preview to demonstrate the Phase 3 reveal experience."
        />

        <AnimatePresence mode="wait">
          {!revealed ? (
            <motion.div
              key="sealed"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.35 }}
            >
              <Card className="relative overflow-hidden border-[#D4B16A]/60 bg-gradient-to-b from-[#651D32] to-[#4c1425] p-10 text-center text-[#FFF8F0] sm:p-14">
                <div className="mx-auto max-w-md space-y-6">
                  <motion.div
                    animate={opening ? { scale: [1, 1.08, 0.95], rotate: [0, -4, 4, 0] } : {}}
                    transition={{ duration: 0.7 }}
                    className="mx-auto flex h-28 w-28 items-center justify-center rounded-full border-2 border-[#D4B16A] bg-[#A51F38] shadow-[0_0_36px_-4px_rgba(212,177,106,0.45)]"
                  >
                    <Gift className="h-12 w-12 text-[#D4B16A]" aria-hidden="true" />
                  </motion.div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4B16A]">
                      {DEMO_REVEAL_RECIPIENT.eventName} · Demo Preview
                    </p>
                    <h2 className="font-serif text-3xl font-bold sm:text-4xl">
                      Your Sealed Envelope Awaits
                    </h2>
                    <p className="text-sm leading-relaxed text-[#F3DDE1]/85">
                      Break the golden wax seal to preview how your Secret Santa recipient’s
                      story, tastes, and wishlist will be unveiled.
                    </p>
                  </div>

                  <div className="pt-2">
                    <Button
                      variant="gold"
                      size="lg"
                      disabled={opening}
                      onClick={handleReveal}
                    >
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      {opening ? 'Unsealing Envelope...' : 'Reveal Demo Recipient'}
                    </Button>
                  </div>

                  <p className="inline-flex items-center gap-1.5 text-xs text-[#F3DDE1]/70">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Real matching &amp; private assignments arrive in Phase 3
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
                      {DEMO_REVEAL_RECIPIENT.initials}
                    </div>
                    <div>
                      <Badge tone="gold">Sample Demo Recipient</Badge>
                      <h2 className="mt-1.5 font-serif text-3xl font-bold text-[#651D32]">
                        {DEMO_REVEAL_RECIPIENT.name}
                      </h2>
                      <p className="text-xs text-[#6E4F58]">
                        {DEMO_REVEAL_RECIPIENT.city} · {DEMO_REVEAL_RECIPIENT.eventName}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setRevealed(false)}>
                      Re-seal Preview
                    </Button>
                    <Button size="sm" onClick={() => navigate('/gift-detective')}>
                      <Search className="h-4 w-4" aria-hidden="true" />
                      Find Gift Ideas
                    </Button>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-[#6E4F58] italic">
                  “{DEMO_REVEAL_RECIPIENT.bio}”
                </p>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="space-y-3 rounded-2xl bg-[#FFF8F0] p-5 border border-[#D99AA8]/30">
                    <h3 className="font-serif text-xl font-bold text-[#651D32]">
                      Preferences &amp; Clues
                    </h3>
                    <div className="space-y-2 text-sm text-[#6E4F58]">
                      <p>
                        <strong className="text-[#651D32]">Categories:</strong>{' '}
                        {DEMO_REVEAL_RECIPIENT.preferences.favoriteCategories.join(', ')}
                      </p>
                      <p>
                        <strong className="text-[#651D32]">Hobbies:</strong>{' '}
                        {DEMO_REVEAL_RECIPIENT.preferences.hobbies.join(', ')}
                      </p>
                      <p>
                        <strong className="text-[#651D32]">Colors:</strong>{' '}
                        {DEMO_REVEAL_RECIPIENT.preferences.favoriteColors.join(', ')}
                      </p>
                      <p>
                        <strong className="text-[#651D32]">Loves:</strong>{' '}
                        {DEMO_REVEAL_RECIPIENT.preferences.likes}
                      </p>
                      <p>
                        <strong className="text-[#651D32]">Avoid:</strong>{' '}
                        {DEMO_REVEAL_RECIPIENT.preferences.dislikes}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 rounded-2xl bg-[#FFF8F0] p-5 border border-[#D99AA8]/30">
                    <h3 className="font-serif text-xl font-bold text-[#651D32]">
                      Wishlist Preview
                    </h3>
                    <div className="space-y-3">
                      {DEMO_REVEAL_RECIPIENT.wishlistPreview.map((item) => (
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
                          <p className="mt-0.5 text-xs text-[#6E4F58]">{item.note}</p>
                        </div>
                      ))}
                    </div>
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
