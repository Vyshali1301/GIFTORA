import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, UserPlus } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DemoBanner } from '../components/ui/DemoBanner';
import { useDemoStore } from '../context/DemoStoreContext';
import { JOINABLE_DEMO_CODES } from '../data/mockData';
import type { GiftEvent } from '../types/giftora';

export const JoinEventPage: React.FC = () => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [joinedEvent, setJoinedEvent] = useState<GiftEvent | null>(null);
  const { joinDemoEventByCode, events } = useDemoStore();
  const navigate = useNavigate();

  const normalized = code.trim().toUpperCase();
  const previewEvent =
    events.find((e) => e.inviteCode.toUpperCase() === normalized) ||
    JOINABLE_DEMO_CODES[normalized];

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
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
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="space-y-2">
          <Badge tone="blush">Invitation</Badge>
          <h1 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
            Join a Secret Santa Circle
          </h1>
          <p className="text-sm text-[#6E4F58]">
            Enter a demo invitation code to preview and join an event locally.
          </p>
        </div>

        <DemoBanner message="Try sample code VILLAGE26 (or HEARTH26 / NOEL2026) to test joining in local demo mode." />

        <Card className="p-6 sm:p-8 space-y-6">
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
                  }}
                  placeholder="e.g., VILLAGE26"
                  className="flex-1 rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm uppercase tracking-wider focus:border-[#A51F38] focus:bg-white focus:outline-none"
                />
                <Button type="submit">
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  Join Event
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E4F58]">
              <span>Sample codes:</span>
              {['VILLAGE26', 'HEARTH26', 'NOEL2026'].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setCode(sample);
                    setError('');
                  }}
                  className="rounded-md border border-[#D99AA8]/50 bg-[#F3DDE1]/40 px-2 py-0.5 font-medium text-[#651D32] hover:bg-[#F3DDE1] cursor-pointer"
                >
                  {sample}
                </button>
              ))}
            </div>
          </form>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#A51F38]/40 bg-[#A51F38]/10 px-4 py-3 text-sm text-[#A51F38]"
            >
              {error}
            </div>
          )}

          {joinedEvent && (
            <div
              role="status"
              className="rounded-2xl border border-[#82977B]/50 bg-[#82977B]/12 p-5 space-y-3"
            >
              <div className="flex items-center gap-2 text-[#3f5239] font-semibold">
                <CheckCircle2 className="h-5 w-5 text-[#82977B]" aria-hidden="true" />
                <span>Joined "{joinedEvent.name}" (Demo)</span>
              </div>
              <Button size="sm" onClick={() => navigate(`/events/${joinedEvent.id}`)}>
                View Event Details
              </Button>
            </div>
          )}

          {previewEvent && !joinedEvent && (
            <div className="rounded-2xl border border-[#D4B16A]/50 bg-[#FFF8F0] p-5 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A51F38]">
                Event Preview
              </p>
              <h2 className="font-serif text-xl font-bold text-[#651D32]">
                {previewEvent.name}
              </h2>
              <p className="text-sm text-[#6E4F58]">{previewEvent.description}</p>
              <p className="text-xs text-[#6E4F58] pt-1">
                Budget: {previewEvent.currency} {previewEvent.budgetMin}–{previewEvent.budgetMax} ·
                Exchange: {previewEvent.exchangeDate}
              </p>
            </div>
          )}
        </Card>
      </div>
    </AppLayout>
  );
};
