import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Eye, PlusCircle, Sparkles } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { AtmosphericBackdrop } from '../components/motion/AtmosphericBackdrop';
import { SceneTransition } from '../components/motion/SceneTransition';
import { useDemoStore } from '../context/DemoStoreContext';
import type { DeliveryMode, GiftEvent } from '../types/giftora';

export const CreateEventPage: React.FC = () => {
  const { isCloudMode, createDemoEvent, createCloudEvent } = useDemoStore();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState('2026-12-23');
  const [exchangeDate, setExchangeDate] = useState('2026-12-24');
  const [budgetMin, setBudgetMin] = useState('25');
  const [budgetMax, setBudgetMax] = useState('50');
  const [currency, setCurrency] = useState('USD');
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>('in-person');
  const [participantLimit, setParticipantLimit] = useState('12');
  const [exchangePreferences, setExchangePreferences] = useState(
    'Wrapped gifts with a handwritten clue card.'
  );
  const [exclusionRules, setExclusionRules] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdEvent, setCreatedEvent] = useState<GiftEvent | null>(null);
  const [sealOpened, setSealOpened] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const min = Number(budgetMin);
    const max = Number(budgetMax);
    const limit = Number(participantLimit);

    if (!name.trim()) {
      setError('Please provide an event name.');
      return;
    }
    if (!description.trim()) {
      setError('Please add a short event description.');
      return;
    }
    if (Number.isNaN(min) || Number.isNaN(max) || min < 0 || max < min) {
      setError('Maximum budget must be greater than or equal to minimum budget.');
      return;
    }
    if (Number.isNaN(limit) || limit < 3) {
      setError('Participant limit must be at least 3.');
      return;
    }

    const payload = {
      name: name.trim(),
      description: description.trim(),
      eventDate,
      exchangeDate,
      budgetMin: min,
      budgetMax: max,
      currency,
      deliveryMode,
      participantLimit: limit,
      exchangePreferences: exchangePreferences.trim() || 'No special rules.',
      exclusionRules: exclusionRules.trim() || 'None specified.',
    };

    if (isCloudMode) {
      setError('');
      setSubmitting(true);
      const res = await createCloudEvent(payload);
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setCreatedEvent(res.event);
      return;
    }

    setError('');
    const ev = createDemoEvent(payload);
    setCreatedEvent(ev);
  };

  return (
    <AppLayout>
      <SceneTransition className="space-y-6">
        {/* Santa's Workshop Header */}
        <section className="relative overflow-hidden rounded-3xl border border-[#D4B16A]/50 bg-gradient-to-br from-[#2b0d17] via-[#54172b] to-[#651D32] p-6 sm:p-7 text-[#FFF8F0] shadow-[0_20px_48px_-16px_rgba(43,13,23,0.45)]">
          <AtmosphericBackdrop variant="kingdom" particleCount={12} />
          <div className="relative z-10 space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#D4B16A]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Santa’s Workshop
            </p>
            <h1 className="font-serif text-3xl font-bold sm:text-4xl">
              Create a Secret Santa Event
            </h1>
            <p className="text-sm text-[#F3DDE1]/85 max-w-2xl">
              Craft your exchange details below and watch your wax-sealed holiday
              invitation come to life beside you.
            </p>
          </div>
        </section>

        <AnimatePresence mode="wait">
          {createdEvent ? (
            <motion.div
              key="created"
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            >
              <Card className="relative overflow-hidden border-[#D4B16A]/65 bg-gradient-to-br from-[#2b0d17] via-[#58182d] to-[#651D32] p-8 sm:p-11 text-center text-[#FFF8F0] space-y-5">
                <AtmosphericBackdrop variant="kingdom" particleCount={18} />
                <div className="relative z-10 max-w-lg mx-auto space-y-4">
                  <motion.div
                    initial={{ scale: 0, rotate: -25 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 18, delay: 0.1 }}
                    className="mx-auto flex h-18 w-18 items-center justify-center rounded-full border-2 border-[#FFF8F0] bg-[#D4B16A] text-[#2D141C] shadow-[0_0_36px_rgba(212,177,106,0.65)]"
                  >
                    <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
                  </motion.div>

                  <h2 className="font-serif text-3xl font-bold">
                    Event Created
                  </h2>
                  <p className="text-sm text-[#F3DDE1]/90">
                    <strong>{createdEvent.name}</strong> has been sealed in your dashboard.
                    Share this invitation code with your circle:
                  </p>
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-[#D4B16A]/70 bg-[#240a13]/70 px-6 py-3 font-mono text-xl font-bold tracking-[0.22em] text-[#D4B16A]">
                    {createdEvent.inviteCode}
                  </div>
                  <div className="flex flex-wrap justify-center gap-3 pt-3">
                    <Button variant="gold" onClick={() => navigate(`/events/${createdEvent.id}`)}>
                      Open Command Centre
                    </Button>
                    <Button
                      variant="outline"
                      className="border-[#F3DDE1]/45 bg-white/10 text-[#FFF8F0] hover:bg-white/20"
                      onClick={() => navigate('/dashboard')}
                    >
                      Back to Dashboard
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          ) : (
            <motion.div
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 gap-8 lg:grid-cols-12"
            >
              <Card className="lg:col-span-7 xl:col-span-8 p-6 sm:p-8">
                <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                  {error && (
                    <motion.div
                      key={error}
                      initial={{ x: -6, opacity: 0 }}
                      animate={{ x: [0, -6, 6, -4, 0], opacity: 1 }}
                      transition={{ duration: 0.35 }}
                      role="alert"
                      className="rounded-xl border border-[#A51F38]/40 bg-[#A51F38]/10 px-4 py-3 text-sm text-[#A51F38]"
                    >
                      {error}
                    </motion.div>
                  )}

                  <div>
                    <label htmlFor="ev-name" className="block text-sm font-medium text-[#651D32] mb-1.5">
                      Event Name *
                    </label>
                    <input
                      id="ev-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Candlelight Book Club Exchange"
                      className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="ev-desc" className="block text-sm font-medium text-[#651D32] mb-1.5">
                      Description *
                    </label>
                    <textarea
                      id="ev-desc"
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe the mood, theme, or gathering details..."
                      className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="ev-date" className="block text-sm font-medium text-[#651D32] mb-1.5">
                        Gathering Date
                      </label>
                      <input
                        id="ev-date"
                        type="date"
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                        className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="ev-exchange" className="block text-sm font-medium text-[#651D32] mb-1.5">
                        Gift Exchange Date
                      </label>
                      <input
                        id="ev-exchange"
                        type="date"
                        value={exchangeDate}
                        onChange={(e) => setExchangeDate(e.target.value)}
                        className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label htmlFor="ev-min" className="block text-sm font-medium text-[#651D32] mb-1.5">
                        Min Budget
                      </label>
                      <input
                        id="ev-min"
                        type="number"
                        min={0}
                        value={budgetMin}
                        onChange={(e) => setBudgetMin(e.target.value)}
                        className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="ev-max" className="block text-sm font-medium text-[#651D32] mb-1.5">
                        Max Budget
                      </label>
                      <input
                        id="ev-max"
                        type="number"
                        min={0}
                        value={budgetMax}
                        onChange={(e) => setBudgetMax(e.target.value)}
                        className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="ev-currency" className="block text-sm font-medium text-[#651D32] mb-1.5">
                        Currency
                      </label>
                      <select
                        id="ev-currency"
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value)}
                        className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                      >
                        <option value="USD">USD ($)</option>
                        <option value="EUR">EUR (€)</option>
                        <option value="GBP">GBP (£)</option>
                        <option value="INR">INR (₹)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="ev-mode" className="block text-sm font-medium text-[#651D32] mb-1.5">
                        Location / Delivery Mode
                      </label>
                      <select
                        id="ev-mode"
                        value={deliveryMode}
                        onChange={(e) => setDeliveryMode(e.target.value as DeliveryMode)}
                        className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                      >
                        <option value="in-person">In-Person Gathering</option>
                        <option value="shipped">Shipped by Mail</option>
                        <option value="hybrid">Hybrid (In-Person + Shipped)</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="ev-limit" className="block text-sm font-medium text-[#651D32] mb-1.5">
                        Participant Limit
                      </label>
                      <input
                        id="ev-limit"
                        type="number"
                        min={3}
                        max={100}
                        value={participantLimit}
                        onChange={(e) => setParticipantLimit(e.target.value)}
                        className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="ev-prefs" className="block text-sm font-medium text-[#651D32] mb-1.5">
                      Gift Exchange Preferences
                    </label>
                    <input
                      id="ev-prefs"
                      type="text"
                      value={exchangePreferences}
                      onChange={(e) => setExchangePreferences(e.target.value)}
                      className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="ev-exclusions" className="block text-sm font-medium text-[#651D32] mb-1.5">
                      Optional Exclusion Note
                    </label>
                    <input
                      id="ev-exclusions"
                      type="text"
                      value={exclusionRules}
                      onChange={(e) => setExclusionRules(e.target.value)}
                      placeholder="Configure exact pairs after creation inside Event Details"
                      className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2 pt-1">
                    <Button type="submit" size="lg" disabled={submitting}>
                      <PlusCircle className="h-4 w-4" aria-hidden="true" />
                      {submitting ? 'Creating Event…' : 'Create Event'}
                    </Button>
                    {!isCloudMode && (
                      <p className="text-xs text-[#5C3E47]">
                        Saved locally in this browser. No automated invitation emails are sent.
                      </p>
                    )}
                  </div>
                </form>
              </Card>

              {/* Interactive Wax-Sealed Invitation Preview */}
              <div className="lg:col-span-5 xl:col-span-4 space-y-3 lg:sticky lg:top-24 h-fit">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A51F38]">
                    Live Invitation Preview
                  </span>
                  <button
                    type="button"
                    onClick={() => setSealOpened((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#651D32] hover:text-[#A51F38] cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    {sealOpened ? 'Seal ribbon' : 'Unseal card'}
                  </button>
                </div>

                <motion.div
                  whileHover={{ rotateX: 2, rotateY: -2, y: -4 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                  style={{ perspective: 900 }}
                  className="relative overflow-hidden rounded-3xl border-2 border-[#D4B16A]/65 bg-gradient-to-b from-[#651D32] via-[#54172b] to-[#3b0f1d] p-1 shadow-[0_24px_50px_-14px_rgba(43,13,23,0.48)]"
                >
                  {/* Satin Gold Cross Ribbon Overlay when sealed */}
                  <AnimatePresence>
                    {!sealOpened && (
                      <motion.button
                        key="ribbon"
                        type="button"
                        onClick={() => setSealOpened(true)}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0, scale: 1.08 }}
                        transition={{ duration: 0.35 }}
                        aria-label="Break wax seal to preview invitation"
                        className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#54172b]/88 backdrop-blur-xs cursor-pointer"
                      >
                        <div className="absolute inset-y-0 w-7 bg-gradient-to-r from-[#b89249] via-[#D4B16A] to-[#b89249] opacity-90" />
                        <div className="absolute inset-x-0 h-7 bg-gradient-to-b from-[#b89249] via-[#D4B16A] to-[#b89249] opacity-90" />
                        <motion.div
                          whileHover={{ scale: 1.12 }}
                          whileTap={{ scale: 0.94 }}
                          className="relative z-10 flex h-18 w-18 flex-col items-center justify-center rounded-full border-2 border-[#FFF8F0] bg-[#A51F38] text-[#D4B16A] shadow-[0_0_28px_rgba(212,177,106,0.6)]"
                        >
                          <Sparkles className="h-6 w-6" aria-hidden="true" />
                        </motion.div>
                        <span className="relative z-10 mt-14 rounded-full bg-[#240a13]/85 px-3 py-1 text-xs font-medium text-[#FFF8F0]">
                          Click seal to unwrap preview
                        </span>
                      </motion.button>
                    )}
                  </AnimatePresence>

                  {/* Inner Parchment Card */}
                  <div className="rounded-[22px] bg-[#FFF8F0] p-6 text-center space-y-4">
                    <div className="flex justify-center">
                      <Badge tone="gold">GIFTORA Invitation</Badge>
                    </div>
                    <h2 className="font-serif text-2xl font-bold text-[#651D32] break-words">
                      {name.trim() || 'Your Secret Santa Event'}
                    </h2>
                    <p className="text-xs leading-relaxed text-[#5C3E47] min-h-[42px]">
                      {description.trim() || 'Your invitation message will appear here as you type.'}
                    </p>

                    <div className="grid grid-cols-2 gap-2.5 border-t border-[#D99AA8]/40 pt-4 text-xs">
                      <div className="rounded-xl bg-[#F3DDE1]/45 p-2.5">
                        <span className="block text-[10px] uppercase tracking-wider text-[#5C3E47]">
                          Budget
                        </span>
                        <strong className="text-[#651D32]">
                          {currency} {budgetMin || '0'}–{budgetMax || '0'}
                        </strong>
                      </div>
                      <div className="rounded-xl bg-[#F3DDE1]/45 p-2.5">
                        <span className="block text-[10px] uppercase tracking-wider text-[#5C3E47]">
                          Exchange
                        </span>
                        <strong className="text-[#651D32]">{exchangeDate}</strong>
                      </div>
                      <div className="rounded-xl bg-[#F3DDE1]/45 p-2.5">
                        <span className="block text-[10px] uppercase tracking-wider text-[#5C3E47]">
                          Mode
                        </span>
                        <strong className="text-[#651D32] capitalize">{deliveryMode}</strong>
                      </div>
                      <div className="rounded-xl bg-[#F3DDE1]/45 p-2.5">
                        <span className="block text-[10px] uppercase tracking-wider text-[#5C3E47]">
                          Max Guests
                        </span>
                        <strong className="text-[#651D32]">{participantLimit || '—'}</strong>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </SceneTransition>
    </AppLayout>
  );
};
