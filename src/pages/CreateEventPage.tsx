import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, PlusCircle } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DemoBanner } from '../components/ui/DemoBanner';
import { useDemoStore } from '../context/DemoStoreContext';
import type { DeliveryMode, GiftEvent } from '../types/giftora';

export const CreateEventPage: React.FC = () => {
  const { createDemoEvent } = useDemoStore();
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
  const [createdEvent, setCreatedEvent] = useState<GiftEvent | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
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

    setError('');
    const ev = createDemoEvent({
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
    });
    setCreatedEvent(ev);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="space-y-2">
          <Badge tone="gold">Event Studio</Badge>
          <h1 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
            Create a Secret Santa Event
          </h1>
          <p className="text-sm text-[#6E4F58]">
            Design your holiday exchange and preview it in your local demo workspace.
          </p>
        </div>

        <DemoBanner message="Events created here are saved to local browser demo state only. No emails or invitations are sent." />

        {createdEvent ? (
          <Card className="p-8 space-y-5 border-[#82977B]/50">
            <div className="flex items-center gap-3 text-[#3f5239]">
              <CheckCircle2 className="h-7 w-7 text-[#82977B]" aria-hidden="true" />
              <h2 className="font-serif text-2xl font-bold text-[#651D32]">
                Demo Event Created Locally
              </h2>
            </div>
            <p className="text-sm text-[#6E4F58]">
              <strong>{createdEvent.name}</strong> has been added to your local demo
              dashboard with invite code <strong>{createdEvent.inviteCode}</strong>.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button onClick={() => navigate(`/events/${createdEvent.id}`)}>
                Open Event Management
              </Button>
              <Button variant="outline" onClick={() => navigate('/dashboard')}>
                Back to Dashboard
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <Card className="lg:col-span-8 p-6 sm:p-8">
              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#A51F38]/40 bg-[#A51F38]/10 px-4 py-3 text-sm text-[#A51F38]"
                  >
                    {error}
                  </div>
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
                    Optional Exclusion Rules (Preview Note)
                  </label>
                  <input
                    id="ev-exclusions"
                    type="text"
                    value={exclusionRules}
                    onChange={(e) => setExclusionRules(e.target.value)}
                    placeholder="e.g., Partners should not draw each other"
                    className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                  />
                </div>

                <Button type="submit" size="lg">
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  Create Demo Event
                </Button>
              </form>
            </Card>

            {/* Live Confirmation Preview */}
            <div className="lg:col-span-4">
              <Card className="p-6 space-y-4 sticky top-24 bg-gradient-to-b from-white to-[#F3DDE1]/30">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A51F38]">
                  Live Card Preview
                </p>
                <h2 className="font-serif text-2xl font-bold text-[#651D32]">
                  {name.trim() || 'Your Secret Santa Event'}
                </h2>
                <p className="text-sm text-[#6E4F58]">
                  {description.trim() || 'Your event description will appear here as you type.'}
                </p>
                <div className="space-y-2 border-t border-[#D99AA8]/30 pt-4 text-xs text-[#6E4F58]">
                  <div className="flex justify-between">
                    <span>Budget</span>
                    <strong className="text-[#651D32]">
                      {currency} {budgetMin || '0'}–{budgetMax || '0'}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Exchange Date</span>
                    <strong className="text-[#651D32]">{exchangeDate}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Mode</span>
                    <strong className="text-[#651D32] capitalize">{deliveryMode}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Max Guests</span>
                    <strong className="text-[#651D32]">{participantLimit || '—'}</strong>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};
