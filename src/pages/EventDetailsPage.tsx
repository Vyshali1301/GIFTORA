import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Copy,
  Gift,
  Heart,
  Sparkles,
  Users,
} from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DemoBanner } from '../components/ui/DemoBanner';
import { useDemoStore } from '../context/DemoStoreContext';

export const EventDetailsPage: React.FC = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const { events } = useDemoStore();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const event = events.find((e) => e.id === eventId) ?? events[0];

  if (!event) {
    return (
      <AppLayout>
        <Card className="p-8 text-center space-y-4">
          <h1 className="font-serif text-2xl font-bold text-[#651D32]">
            Event Not Found
          </h1>
          <Button onClick={() => navigate('/dashboard')}>Back to Dashboard</Button>
        </Card>
      </AppLayout>
    );
  }

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(event.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#6E4F58] hover:text-[#A51F38]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Dashboard
        </Link>

        <DemoBanner message="This is a local demo event management view. Invitations and matching are simulated in Phase 1 and will connect to backend services in Phase 3." />

        <Card className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge tone={event.status === 'active' ? 'cherry' : event.status === 'upcoming' ? 'gold' : 'pine'}>
                  {event.status.toUpperCase()}
                </Badge>
                <span className="text-xs text-[#6E4F58] capitalize">
                  {event.deliveryMode} exchange
                </span>
              </div>
              <h1 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
                {event.name}
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-[#6E4F58]">
                {event.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button variant="outline" onClick={() => navigate('/preferences')}>
                <Heart className="h-4 w-4" aria-hidden="true" />
                My Preferences
              </Button>
              <Button onClick={() => navigate('/reveal')}>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Reveal Preview
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-[#D99AA8]/30 pt-5">
            <div className="rounded-xl bg-[#FFF8F0] p-4 border border-[#D99AA8]/30">
              <div className="flex items-center gap-2 text-xs text-[#6E4F58]">
                <Calendar className="h-4 w-4 text-[#A51F38]" aria-hidden="true" />
                <span>Exchange Date</span>
              </div>
              <p className="mt-1 font-serif text-xl font-bold text-[#651D32]">
                {event.exchangeDate}
              </p>
              <p className="text-xs text-[#6E4F58]">Gathering: {event.eventDate}</p>
            </div>

            <div className="rounded-xl bg-[#FFF8F0] p-4 border border-[#D99AA8]/30">
              <div className="flex items-center gap-2 text-xs text-[#6E4F58]">
                <Gift className="h-4 w-4 text-[#A51F38]" aria-hidden="true" />
                <span>Budget Range</span>
              </div>
              <p className="mt-1 font-serif text-xl font-bold text-[#651D32]">
                {event.currency} {event.budgetMin} – {event.budgetMax}
              </p>
              <p className="text-xs text-[#6E4F58]">Recommended gift spend</p>
            </div>

            <div className="rounded-xl bg-[#FFF8F0] p-4 border border-[#D99AA8]/30">
              <div className="flex items-center gap-2 text-xs text-[#6E4F58]">
                <Users className="h-4 w-4 text-[#A51F38]" aria-hidden="true" />
                <span>Participants</span>
              </div>
              <p className="mt-1 font-serif text-xl font-bold text-[#651D32]">
                {event.participants.length} / {event.participantLimit}
              </p>
              <Link
                to={`/events/${event.id}/participants`}
                className="text-xs font-medium text-[#A51F38] hover:underline"
              >
                Manage participants →
              </Link>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-bold text-[#651D32]">
                Participants ({event.participants.length})
              </h2>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate(`/events/${event.id}/participants`)}
              >
                Invite / Manage
              </Button>
            </div>

            <div className="divide-y divide-[#D99AA8]/25">
              {event.participants.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#651D32] text-xs font-semibold text-[#FFF8F0]">
                      {p.initials}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#651D32]">
                        {p.name}{' '}
                        {p.role === 'host' && (
                          <span className="ml-1 text-xs font-normal text-[#A51F38]">(Host)</span>
                        )}
                      </p>
                      <p className="text-xs text-[#6E4F58]">{p.email}</p>
                    </div>
                  </div>
                  <Badge tone={p.status === 'preferences-set' ? 'pine' : p.status === 'joined' ? 'gold' : 'blush'}>
                    {p.status.replace('-', ' ')}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>

          <div className="lg:col-span-5 space-y-6">
            <Card className="p-6 space-y-3">
              <h2 className="font-serif text-xl font-bold text-[#651D32]">
                Invite Code (Demo)
              </h2>
              <p className="text-xs text-[#6E4F58]">
                Share this demo code so friends can preview joining your circle on the Join
                Event page.
              </p>
              <div className="flex items-center justify-between rounded-xl border border-[#D4B16A]/60 bg-[#FFF8F0] px-4 py-3">
                <span className="font-mono text-base font-bold tracking-widest text-[#651D32]">
                  {event.inviteCode}
                </span>
                <Button variant="ghost" size="sm" onClick={copyCode}>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>
            </Card>

            <Card className="p-6 space-y-3">
              <h2 className="font-serif text-xl font-bold text-[#651D32]">
                Exchange Rules
              </h2>
              <div className="space-y-2 text-sm text-[#6E4F58]">
                <p>
                  <strong className="text-[#651D32]">Preferences:</strong>{' '}
                  {event.exchangePreferences}
                </p>
                <p>
                  <strong className="text-[#651D32]">Exclusions:</strong>{' '}
                  {event.exclusionRules}
                </p>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
