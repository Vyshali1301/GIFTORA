import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Copy,
  Gift,
  Heart,
  Lock,
  Plus,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trash2,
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
  const {
    events,
    addExclusion,
    removeExclusion,
    runEventMatching,
    resetEventMatching,
  } = useDemoStore();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  // Exclusion form state
  const event = events.find((e) => e.id === eventId) ?? events[0];
  const [giverId, setGiverId] = useState('');
  const [receiverId, setReceiverId] = useState('');
  const [bidirectional, setBidirectional] = useState(true);
  const [exclusionError, setExclusionError] = useState('');

  // Matching state
  const [matchError, setMatchError] = useState('');
  const [matchSuccess, setMatchSuccess] = useState('');
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);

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

  const exclusions = event.exclusions ?? [];
  const isMatched = event.matchingStatus === 'matched';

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

  const handleAddExclusion = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addExclusion(event.id, giverId, receiverId, bidirectional);
    if (!res.ok) {
      setExclusionError(res.error);
      return;
    }
    setExclusionError('');
    setGiverId('');
    setReceiverId('');
  };

  const handleRunMatching = () => {
    const res = runEventMatching(event.id);
    if (!res.ok) {
      setMatchError(res.error);
      setMatchSuccess('');
      return;
    }
    setMatchError('');
    setConfirmRegenerate(false);
    setMatchSuccess(
      `Valid one-to-one matching generated for ${event.participants.length} participants. Individual assignments stay hidden.`
    );
  };

  const handleResetAndRematch = () => {
    resetEventMatching(event.id);
    const res = runEventMatching(event.id);
    setConfirmRegenerate(false);
    if (!res.ok) {
      setMatchError(res.error);
      setMatchSuccess('');
      return;
    }
    setMatchError('');
    setMatchSuccess(
      `Matching reset and regenerated for ${event.participants.length} participants. Assignments remain hidden.`
    );
  };

  const nameById = (id: string) =>
    event.participants.find((p) => p.id === id)?.name ?? 'Unknown';

  return (
    <AppLayout>
      <div className="space-y-6">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#5C3E47] hover:text-[#A51F38]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Dashboard
        </Link>

        <DemoBanner
          title="Local Demo Matching Notice"
          message="Matching runs genuinely inside your browser with full constraint checking, stored in localStorage. Because there is no backend server, localStorage is NOT secure multi-user privacy."
        />

        <Card className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge
                  tone={
                    event.status === 'active'
                      ? 'cherry'
                      : event.status === 'upcoming'
                      ? 'gold'
                      : 'pine'
                  }
                >
                  {event.status.toUpperCase()}
                </Badge>
                <Badge tone={isMatched ? 'pine' : 'blush'}>
                  {isMatched ? 'Matched (Hidden)' : 'Not Matched Yet'}
                </Badge>
                <span className="text-xs text-[#5C3E47] capitalize">
                  {event.deliveryMode} exchange
                </span>
              </div>
              <h1 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
                {event.name}
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-[#5C3E47]">
                {event.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button variant="outline" onClick={() => navigate('/preferences')}>
                <Heart className="h-4 w-4" aria-hidden="true" />
                My Preferences
              </Button>
              <Button onClick={() => navigate(`/reveal?event=${event.id}`)}>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {isMatched ? 'Open My Reveal' : 'Reveal Screen'}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-[#D99AA8]/30 pt-5">
            <div className="rounded-xl bg-[#FFF8F0] p-4 border border-[#D99AA8]/30">
              <div className="flex items-center gap-2 text-xs text-[#5C3E47]">
                <Calendar className="h-4 w-4 text-[#A51F38]" aria-hidden="true" />
                <span>Exchange Date</span>
              </div>
              <p className="mt-1 font-serif text-xl font-bold text-[#651D32]">
                {event.exchangeDate}
              </p>
              <p className="text-xs text-[#5C3E47]">Gathering: {event.eventDate}</p>
            </div>

            <div className="rounded-xl bg-[#FFF8F0] p-4 border border-[#D99AA8]/30">
              <div className="flex items-center gap-2 text-xs text-[#5C3E47]">
                <Gift className="h-4 w-4 text-[#A51F38]" aria-hidden="true" />
                <span>Budget Range</span>
              </div>
              <p className="mt-1 font-serif text-xl font-bold text-[#651D32]">
                {event.currency} {event.budgetMin} – {event.budgetMax}
              </p>
              <p className="text-xs text-[#5C3E47]">Recommended gift spend</p>
            </div>

            <div className="rounded-xl bg-[#FFF8F0] p-4 border border-[#D99AA8]/30">
              <div className="flex items-center gap-2 text-xs text-[#5C3E47]">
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

        {/* Secret Santa Matching Engine Card */}
        <Card className="p-6 sm:p-7 space-y-5 border-[#D4B16A]/55 bg-gradient-to-br from-white to-[#F3DDE1]/25">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-[#A51F38]" aria-hidden="true" />
                <h2 className="font-serif text-2xl font-bold text-[#651D32]">
                  Secret Santa Matching Engine
                </h2>
              </div>
              <p className="text-sm text-[#5C3E47]">
                Guarantees one-to-one assignments with zero self-matches and respects all
                directed or mutual exclusions.
              </p>
            </div>

            {!isMatched ? (
              <Button onClick={handleRunMatching}>
                <Shuffle className="h-4 w-4" aria-hidden="true" />
                Run Secret Santa Matching
              </Button>
            ) : !confirmRegenerate ? (
              <Button variant="outline" onClick={() => setConfirmRegenerate(true)}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset &amp; Regenerate
              </Button>
            ) : null}
          </div>

          {confirmRegenerate && (
            <div
              role="alertdialog"
              aria-label="Confirm matching regeneration"
              className="rounded-xl border border-[#A51F38]/40 bg-[#A51F38]/8 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2.5 text-sm text-[#651D32]">
                <AlertTriangle className="h-5 w-5 shrink-0 text-[#A51F38]" aria-hidden="true" />
                <span>
                  This will clear the existing assignments and generate a brand-new
                  matching. Are you sure?
                </span>
              </div>
              <div className="flex gap-2 shrink-0">
                <Button size="sm" onClick={handleResetAndRematch}>
                  Confirm Regenerate
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmRegenerate(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {matchError && (
            <div
              role="alert"
              className="rounded-xl border border-[#A51F38]/45 bg-[#A51F38]/10 px-4 py-3 text-sm text-[#A51F38]"
            >
              {matchError}
            </div>
          )}

          {(matchSuccess || isMatched) && !matchError && (
            <div
              role="status"
              className="rounded-xl border border-[#82977B]/50 bg-[#82977B]/15 px-4 py-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-2.5 text-sm text-[#3f5239]">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#82977B]" aria-hidden="true" />
                <span>
                  {matchSuccess ||
                    `Matching active for ${event.participants.length} participants${
                      event.matchedAt ? ` (generated ${event.matchedAt})` : ''
                    }. Full assignment list is never displayed here.`}
                </span>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate(`/reveal?event=${event.id}`)}
              >
                Reveal My Recipient
              </Button>
            </div>
          )}
        </Card>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Participants List */}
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
                          <span className="ml-1 text-xs font-normal text-[#A51F38]">
                            (Host)
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-[#5C3E47]">{p.email}</p>
                    </div>
                  </div>
                  <Badge
                    tone={
                      p.status === 'preferences-set'
                        ? 'pine'
                        : p.status === 'joined'
                        ? 'gold'
                        : 'blush'
                    }
                  >
                    {p.status.replace('-', ' ')}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>

          {/* Right Column: Structured Exclusions + Invite Code */}
          <div className="lg:col-span-5 space-y-6">
            <Card className="p-6 space-y-4">
              <h2 className="font-serif text-xl font-bold text-[#651D32]">
                Exclusion Rules
              </h2>
              <p className="text-xs text-[#5C3E47]">
                Prevent specific pairs from drawing each other (self-assignment is always
                blocked).
              </p>

              <form onSubmit={handleAddExclusion} className="space-y-3">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <select
                    aria-label="Exclusion giver"
                    value={giverId}
                    onChange={(e) => setGiverId(e.target.value)}
                    className="rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3 py-2 text-xs focus:border-[#A51F38] focus:bg-white focus:outline-none"
                  >
                    <option value="">Person A...</option>
                    {event.participants.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Exclusion receiver"
                    value={receiverId}
                    onChange={(e) => setReceiverId(e.target.value)}
                    className="rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3 py-2 text-xs focus:border-[#A51F38] focus:bg-white focus:outline-none"
                  >
                    <option value="">Cannot draw...</option>
                    {event.participants.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2 text-xs text-[#5C3E47] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bidirectional}
                    onChange={(e) => setBidirectional(e.target.checked)}
                    className="rounded border-[#D99AA8] text-[#A51F38]"
                  />
                  Mutual exclusion (neither can draw the other)
                </label>

                {exclusionError && (
                  <p role="alert" className="text-xs text-[#A51F38]">
                    {exclusionError}
                  </p>
                )}

                <Button type="submit" variant="secondary" size="sm" fullWidth>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Exclusion Rule
                </Button>
              </form>

              {exclusions.length === 0 ? (
                <p className="text-xs italic text-[#5C3E47]">
                  No custom exclusions configured yet.
                </p>
              ) : (
                <ul className="space-y-2 pt-1">
                  {exclusions.map((ex) => (
                    <li
                      key={ex.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#D99AA8]/40 bg-[#FFF8F0] px-3 py-2 text-xs text-[#651D32]"
                    >
                      <span>
                        <strong>{nameById(ex.giverId)}</strong>{' '}
                        {ex.bidirectional ? '↔' : '→'}{' '}
                        <strong>{nameById(ex.receiverId)}</strong>
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove exclusion for ${nameById(ex.giverId)}`}
                        onClick={() => removeExclusion(event.id, ex.id)}
                        className="text-[#5C3E47] hover:text-[#A51F38] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-6 space-y-3">
              <h2 className="font-serif text-xl font-bold text-[#651D32]">
                Invite Code (Demo)
              </h2>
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
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
