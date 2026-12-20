import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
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
import { AtmosphericBackdrop } from '../components/motion/AtmosphericBackdrop';
import { SceneTransition } from '../components/motion/SceneTransition';
import { useDemoStore } from '../context/DemoStoreContext';
import type { ParticipantNotification } from '../types/giftora';

const CEREMONY_STEPS = [
  'Gathering circle members…',
  'Verifying exclusion constraints…',
  'Sealing private one-to-one pairings…',
];

export const EventDetailsPage: React.FC = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const {
    user,
    events,
    isCloudMode,
    isHostOfEvent,
    addExclusion,
    addCloudExclusion,
    removeExclusion,
    runEventMatching,
    runCloudMatching,
    resetEventMatching,
    withdrawParticipant,
    withdrawCloudParticipant,
    fetchCloudNotifications,
    getEventAuditLog,
    getEventRevealedCount,
  } = useDemoStore();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const event = events.find((e) => e.id === eventId);
  const [giverId, setGiverId] = useState('');
  const [receiverId, setReceiverId] = useState('');
  const [bidirectional, setBidirectional] = useState(true);
  const [exclusionError, setExclusionError] = useState('');

  const [matchError, setMatchError] = useState('');
  const [matchSuccess, setMatchSuccess] = useState('');
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);
  const [ceremonyActive, setCeremonyActive] = useState(false);
  const [ceremonyStep, setCeremonyStep] = useState(0);
  const [withdrawFeedback, setWithdrawFeedback] = useState<{
    tone: 'ok' | 'warn' | 'error';
    text: string;
    pendingParticipantId?: string;
  } | null>(null);
  const [cloudNotifications, setCloudNotifications] = useState<ParticipantNotification[]>([]);
  const [busyAction, setBusyAction] = useState(false);

  useEffect(() => {
    if (!isCloudMode || !event?.id) {
      setCloudNotifications([]);
      return;
    }
    let cancelled = false;
    void fetchCloudNotifications(event.id).then((items) => {
      if (!cancelled) setCloudNotifications(items);
    });
    return () => {
      cancelled = true;
    };
  }, [isCloudMode, event?.id, event?.version, fetchCloudNotifications]);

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
  const isHost = isHostOfEvent(event);
  const myParticipant = event.participants.find(
    (p) => p.email.trim().toLowerCase() === user.email.trim().toLowerCase()
  );
  const activeCount = event.participants.filter((p) => p.status !== 'withdrawn').length;
  const revealedCount = getEventRevealedCount(event.id);
  const auditLog = getEventAuditLog(event.id);
  const prefsReadyCount = event.participants.filter(
    (p) => p.status === 'preferences-set'
  ).length;

  const handleWithdraw = async (
    participantId: string,
    policy: 'preserve-revealed' | 'controlled-rematch' = 'preserve-revealed'
  ) => {
    if (isCloudMode) {
      if (busyAction) return;
      setBusyAction(true);
      const res = await withdrawCloudParticipant(event.id, participantId, policy);
      setBusyAction(false);
      if (!res.ok) {
        setWithdrawFeedback({
          tone: res.requiresOrganizerAction ? 'warn' : 'error',
          text: res.error,
          pendingParticipantId: res.requiresOrganizerAction ? participantId : undefined,
        });
        return;
      }
      setWithdrawFeedback({ tone: 'ok', text: res.message });
      return;
    }

    const res = withdrawParticipant(event.id, participantId, policy);
    if (!res.ok) {
      setWithdrawFeedback({
        tone: res.requiresOrganizerAction ? 'warn' : 'error',
        text: res.error,
        pendingParticipantId:
          res.reason === 'revealed-constraints-unsatisfiable'
            ? participantId
            : undefined,
      });
      return;
    }
    setWithdrawFeedback({ tone: 'ok', text: res.message });
  };
  const readinessPct = Math.round(
    ((prefsReadyCount / Math.max(1, event.participants.length)) * 0.6 +
      (isMatched ? 0.4 : 0.1)) *
      100
  );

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

  const handleAddExclusion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCloudMode) {
      if (busyAction) return;
      setBusyAction(true);
      const res = await addCloudExclusion(event.id, giverId, receiverId, bidirectional);
      setBusyAction(false);
      if (!res.ok) {
        setExclusionError(res.error);
        return;
      }
      setExclusionError('');
      setGiverId('');
      setReceiverId('');
      return;
    }

    const res = addExclusion(event.id, giverId, receiverId, bidirectional);
    if (!res.ok) {
      setExclusionError(res.error);
      return;
    }
    setExclusionError('');
    setGiverId('');
    setReceiverId('');
  };

  const executeMatchingCeremony = (isReset: boolean) => {
    setMatchError('');
    setMatchSuccess('');
    setConfirmRegenerate(false);
    setCeremonyActive(true);
    setCeremonyStep(0);

    setTimeout(() => setCeremonyStep(1), 420);
    setTimeout(() => setCeremonyStep(2), 880);
    setTimeout(() => {
      if (isCloudMode) {
        void runCloudMatching(event.id).then((res) => {
          setCeremonyActive(false);
          if (!res.ok) {
            setMatchError(res.error);
            return;
          }
          setMatchSuccess(
            `Valid one-to-one matching sealed for ${res.activeCount} participants. Individual assignments remain hidden.`
          );
        });
        return;
      }

      if (isReset) {
        resetEventMatching(event.id);
      }
      const res = runEventMatching(event.id);
      setCeremonyActive(false);
      if (!res.ok) {
        setMatchError(res.error);
        return;
      }
      setMatchSuccess(
        `Valid one-to-one matching sealed for ${event.participants.length} participants. Individual assignments remain hidden.`
      );
    }, 1350);
  };

  const nameById = (id: string) =>
    event.participants.find((p) => p.id === id)?.name ?? 'Unknown';

  return (
    <AppLayout>
      <SceneTransition className="space-y-6">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#5C3E47] hover:text-[#A51F38]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Dashboard
        </Link>

        <DemoBanner
          title="Local Matching Privacy Notice"
          message="Matching runs genuinely inside your browser with full constraint checking, stored in localStorage. Without a backend server, localStorage is NOT secure multi-user privacy."
        />

        {/* Command Centre Hero Header */}
        <section className="relative overflow-hidden rounded-3xl border border-[#D4B16A]/50 bg-gradient-to-br from-[#2b0d17] via-[#54172b] to-[#651D32] p-6 sm:p-8 text-[#FFF8F0] shadow-[0_22px_50px_-16px_rgba(43,13,23,0.45)]">
          <AtmosphericBackdrop variant="twilight" particleCount={12} />

          <div className="relative z-10 space-y-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Badge tone="gold" className="!bg-[#D4B16A]/25 !text-[#FFF8F0] !border-[#D4B16A]/65">
                    {event.status.toUpperCase()}
                  </Badge>
                  <Badge
                    tone={isMatched ? 'pine' : 'blush'}
                    className={
                      isMatched
                        ? '!bg-[#82977B]/30 !text-[#FFF8F0] !border-[#82977B]/65'
                        : '!bg-white/15 !text-[#FFF8F0] !border-white/30'
                    }
                  >
                    {isMatched ? 'Matched (Hidden)' : 'Awaiting Match'}
                  </Badge>
                  <span className="text-xs text-[#F3DDE1]/80 capitalize">
                    {event.deliveryMode} exchange
                  </span>
                </div>
                <h1 className="font-serif text-3xl font-bold sm:text-4xl">
                  {event.name}
                </h1>
                <p className="max-w-2xl text-sm leading-relaxed text-[#F3DDE1]/85">
                  {event.description}
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Button
                  variant="outline"
                  className="border-[#F3DDE1]/40 bg-white/10 text-[#FFF8F0] hover:bg-white/20"
                  onClick={() => navigate('/preferences')}
                >
                  <Heart className="h-4 w-4" aria-hidden="true" />
                  My Preferences
                </Button>
                <Button variant="gold" onClick={() => navigate(`/reveal?event=${event.id}`)}>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  {isMatched ? 'Open My Reveal' : 'Reveal Screen'}
                </Button>
              </div>
            </div>

            {/* Readiness Progress Meter */}
            <div className="rounded-2xl border border-[#F3DDE1]/15 bg-[#2b0d17]/45 p-4 backdrop-blur-xs space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-[#F3DDE1]">
                <span>Circle Readiness ({prefsReadyCount}/{event.participants.length} preferences ready)</span>
                <span className="text-[#D4B16A] font-semibold">{readinessPct}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${readinessPct}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className="h-full rounded-full bg-gradient-to-r from-[#D99AA8] via-[#D4B16A] to-[#FFF8F0]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-white/10 p-4 border border-[#F3DDE1]/15">
                <div className="flex items-center gap-2 text-xs text-[#D4B16A]">
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                  <span>Exchange Date</span>
                </div>
                <p className="mt-1 font-serif text-xl font-bold">{event.exchangeDate}</p>
                <p className="text-xs text-[#F3DDE1]/75">Gathering: {event.eventDate}</p>
              </div>
              <div className="rounded-xl bg-white/10 p-4 border border-[#F3DDE1]/15">
                <div className="flex items-center gap-2 text-xs text-[#D4B16A]">
                  <Gift className="h-4 w-4" aria-hidden="true" />
                  <span>Budget Range</span>
                </div>
                <p className="mt-1 font-serif text-xl font-bold">
                  {event.currency} {event.budgetMin} – {event.budgetMax}
                </p>
                <p className="text-xs text-[#F3DDE1]/75">Recommended gift spend</p>
              </div>
              <div className="rounded-xl bg-white/10 p-4 border border-[#F3DDE1]/15">
                <div className="flex items-center gap-2 text-xs text-[#D4B16A]">
                  <Users className="h-4 w-4" aria-hidden="true" />
                  <span>Participants</span>
                </div>
                <p className="mt-1 font-serif text-xl font-bold">
                  {event.participants.length} / {event.participantLimit}
                </p>
                <Link
                  to={`/events/${event.id}/participants`}
                  className="text-xs font-medium text-[#D4B16A] hover:underline"
                >
                  Open Circle Constellation →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Ceremonial Secret Santa Matching Card */}
        <Card className="relative overflow-hidden p-6 sm:p-7 space-y-5 border-[#D4B16A]/60 bg-gradient-to-br from-white to-[#F3DDE1]/30">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-[#A51F38]" aria-hidden="true" />
                <h2 className="font-serif text-2xl font-bold text-[#651D32]">
                  Matching Ceremony
                </h2>
              </div>
              <p className="text-sm text-[#5C3E47]">
                Generates a verified one-to-one pairing honoring every exclusion rule.
                Individual assignments are never listed here.
              </p>
            </div>

            {isHost ? (
              !isMatched ? (
                <Button disabled={ceremonyActive} onClick={() => executeMatchingCeremony(false)}>
                  <Shuffle className="h-4 w-4" aria-hidden="true" />
                  Run Secret Santa Matching
                </Button>
              ) : !confirmRegenerate && !ceremonyActive ? (
                <Button variant="outline" onClick={() => setConfirmRegenerate(true)}>
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Reset &amp; Regenerate
                </Button>
              ) : null
            ) : isMatched ? (
              <Button variant="secondary" onClick={() => navigate(`/reveal?event=${event.id}`)}>
                Reveal My Recipient
              </Button>
            ) : (
              <Badge tone="gold">Waiting for Host to Match</Badge>
            )}
          </div>

          {/* Interactive Matching Ceremony Overlay */}
          <AnimatePresence>
            {ceremonyActive && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="rounded-2xl border border-[#D4B16A]/60 bg-gradient-to-r from-[#2b0d17] via-[#651D32] to-[#2b0d17] p-6 text-center text-[#FFF8F0] space-y-3"
              >
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
                  className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-[#D4B16A] bg-[#A51F38]/40"
                >
                  <Sparkles className="h-6 w-6 text-[#D4B16A]" aria-hidden="true" />
                </motion.div>
                <p className="font-serif text-xl font-bold text-[#D4B16A]">
                  {CEREMONY_STEPS[ceremonyStep]}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {confirmRegenerate && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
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
                  <Button size="sm" onClick={() => executeMatchingCeremony(true)}>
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
              </motion.div>
            )}
          </AnimatePresence>

          {matchError && (
            <div
              role="alert"
              className="rounded-xl border border-[#A51F38]/45 bg-[#A51F38]/10 px-4 py-3 text-sm text-[#A51F38]"
            >
              {matchError}
            </div>
          )}

          {(matchSuccess || isMatched) && !matchError && !ceremonyActive && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              role="status"
              className="rounded-xl border border-[#82977B]/50 bg-[#82977B]/15 px-4 py-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-2.5 text-sm text-[#3f5239]">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#82977B]" aria-hidden="true" />
                <span>
                  {matchSuccess ||
                    `Matching active for ${event.participants.length} participants${
                      event.matchedAt ? ` (sealed ${event.matchedAt})` : ''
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
            </motion.div>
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
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={
                        p.status === 'withdrawn'
                          ? 'cherry'
                          : p.status === 'preferences-set'
                          ? 'pine'
                          : p.status === 'joined'
                          ? 'gold'
                          : 'blush'
                      }
                    >
                      {p.status.replace('-', ' ')}
                    </Badge>
                    {p.status !== 'withdrawn' && (isHost || myParticipant?.id === p.id) && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleWithdraw(p.id)}
                        aria-label={`Withdraw ${p.name}`}
                      >
                        {myParticipant?.id === p.id && !isHost ? 'Leave Circle' : 'Withdraw'}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {withdrawFeedback && (
              <div
                role={withdrawFeedback.tone === 'ok' ? 'status' : 'alert'}
                className={`rounded-xl border px-4 py-3 text-xs space-y-2 ${
                  withdrawFeedback.tone === 'ok'
                    ? 'border-[#82977B]/50 bg-[#82977B]/15 text-[#3f5239]'
                    : withdrawFeedback.tone === 'warn'
                    ? 'border-[#D4B16A]/65 bg-[#D4B16A]/15 text-[#651D32]'
                    : 'border-[#A51F38]/45 bg-[#A51F38]/10 text-[#A51F38]'
                }`}
              >
                <p>{withdrawFeedback.text}</p>
                {withdrawFeedback.pendingParticipantId && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      size="sm"
                      onClick={() =>
                        handleWithdraw(
                          withdrawFeedback.pendingParticipantId!,
                          'controlled-rematch'
                        )
                      }
                    >
                      Authorize Controlled Rematch
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setWithdrawFeedback(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                )}
              </div>
            )}

            <div className="rounded-2xl border border-[#D99AA8]/35 bg-[#FFF8F0]/70 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#651D32]">
                <span>Safe Dropout &amp; Audit Status</span>
                <span className="text-[#5C3E47]">
                  {activeCount} active · {revealedCount} revealed · v{event.version ?? 1}
                </span>
              </div>
              {auditLog.length === 0 ? (
                <p className="text-xs text-[#5C3E47]">
                  No withdrawals recorded. Private assignment mappings are never stored in
                  this audit trail.
                </p>
              ) : (
                <ul className="space-y-1.5 text-xs text-[#5C3E47]">
                  {auditLog.slice(0, 4).map((entry) => (
                    <li
                      key={entry.id}
                      className="rounded-lg bg-white/80 border border-[#D99AA8]/30 px-3 py-2"
                    >
                      <span className="font-semibold text-[#651D32]">
                        {entry.scenario.replace(/-/g, ' ')}
                      </span>{' '}
                      — {entry.summary}
                    </li>
                  ))}
                </ul>
              )}
              {isCloudMode && cloudNotifications.length > 0 && (
                <div className="mt-3 space-y-1.5 border-t border-[#D99AA8]/30 pt-3">
                  <p className="text-xs font-semibold text-[#A51F38]">
                    Your Notifications ({cloudNotifications.length})
                  </p>
                  <ul className="space-y-1.5 text-xs text-[#5C3E47]">
                    {cloudNotifications.map((n) => (
                      <li
                        key={n.id}
                        className="rounded-lg border border-[#D4B16A]/45 bg-[#FFF8F0] px-3 py-2"
                      >
                        <strong className="text-[#651D32]">{n.title}:</strong> {n.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </Card>

          {/* Exclusions + Invite Code */}
          <div className="lg:col-span-5 space-y-6">
            <Card className="p-6 space-y-4">
              <h2 className="font-serif text-xl font-bold text-[#651D32]">
                Exclusion Rules
              </h2>
              <p className="text-xs text-[#5C3E47]">
                Prevent specific pairs from drawing each other (self-assignment is always
                blocked).
              </p>

              {(!isCloudMode || isHost) && (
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

                <Button type="submit" variant="secondary" size="sm" fullWidth disabled={busyAction}>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Exclusion Rule
                </Button>
                </form>
              )}

              <AnimatePresence initial={false}>
                {exclusions.length === 0 ? (
                  <p className="text-xs italic text-[#5C3E47]">
                    No custom exclusions configured yet.
                  </p>
                ) : (
                  <ul className="space-y-2 pt-1">
                    {exclusions.map((ex) => (
                      <motion.li
                        key={ex.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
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
                      </motion.li>
                    ))}
                  </ul>
                )}
              </AnimatePresence>
            </Card>

            <Card className="p-6 space-y-3">
              <h2 className="font-serif text-xl font-bold text-[#651D32]">
                Invite Code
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
      </SceneTransition>
    </AppLayout>
  );
};
