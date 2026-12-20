import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Search, Star, Trash2, UserPlus, Users } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { AtmosphericBackdrop } from '../components/motion/AtmosphericBackdrop';
import { InteractiveSpotlightCard } from '../components/motion/InteractiveSpotlightCard';
import { SceneTransition } from '../components/motion/SceneTransition';
import { useDemoStore } from '../context/DemoStoreContext';

export const ParticipantsPage: React.FC = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const { isCloudMode, events, addParticipant, removeParticipant, isHostOfEvent } = useDemoStore();

  const event = events.find((e) => e.id === eventId);
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  // Strictly alphabetical public constellation layout (never encodes assignments)
  const constellationNodes = useMemo(() => {
    if (!event) return [];
    const sorted = [...event.participants].sort((a, b) => a.name.localeCompare(b.name));
    return sorted.map((p, idx) => {
      const pct = sorted.length === 1 ? 50 : 12 + (idx / (sorted.length - 1)) * 76;
      const y = idx % 2 === 0 ? 36 : 64;
      return { participant: p, x: pct, y };
    });
  }, [event]);

  if (!event) {
    return (
      <AppLayout>
        <Card className="p-8 text-center space-y-4">
          <h1 className="font-serif text-2xl font-bold text-[#651D32]">
            Event Not Found
          </h1>
          <Link to="/dashboard">
            <Button>Back to Dashboard</Button>
          </Link>
        </Card>
      </AppLayout>
    );
  }

  const isHost = isHostOfEvent(event);

  const filtered = event.participants.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (isCloudMode) {
      setError(
        `In cloud mode, participants join themselves using invitation code ${event.inviteCode}.`
      );
      return;
    }
    if (event.matchingStatus === 'matched') {
      setError(
        'Matching is already sealed for this circle. Reset matching in Event Details before adding new guests so everyone receives a valid assignment.'
      );
      return;
    }
    if (!name.trim()) {
      setError('Please enter a participant name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    const isDuplicate = event.participants.some(
      (p) => p.email.trim().toLowerCase() === normalizedEmail
    );
    if (isDuplicate) {
      setError('A participant with this email address is already in this circle.');
      return;
    }
    setError('');
    addParticipant(event.id, {
      name: name.trim(),
      email: email.trim(),
      status: 'invited',
    });
    setName('');
    setEmail('');
  };

  return (
    <AppLayout>
      <SceneTransition className="space-y-6">
        <Link
          to={`/events/${event.id}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#5C3E47] hover:text-[#A51F38]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to {event.name}
        </Link>

        {/* Interactive Mini-Constellation Banner */}
        <section className="relative overflow-hidden rounded-3xl border border-[#D4B16A]/50 bg-gradient-to-br from-[#2b0d17] via-[#4a1627] to-[#651D32] p-6 text-[#FFF8F0] shadow-[0_20px_48px_-14px_rgba(43,13,23,0.45)]">
          <AtmosphericBackdrop variant="twilight" particleCount={10} />

          <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end mb-4">
            <div className="space-y-1">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#D4B16A]">
                <Star className="h-3.5 w-3.5" aria-hidden="true" />
                Circle Constellation
              </p>
              <h1 className="font-serif text-3xl font-bold">
                {event.name} Guests
              </h1>
              <p className="text-xs text-[#F3DDE1]/85">
                Public star links are alphabetical and never reveal Secret Santa assignments.
              </p>
            </div>
            <Link to="/constellation">
              <Button
                variant="outline"
                size="sm"
                className="border-[#D4B16A]/50 bg-white/10 text-[#FFF8F0] hover:bg-white/20"
              >
                Full Sky View
              </Button>
            </Link>
          </div>

          <div className="relative h-32 w-full rounded-2xl border border-[#F3DDE1]/15 bg-[#240a13]/45 overflow-hidden">
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              {constellationNodes.map((node, i) => {
                const next = constellationNodes[i + 1];
                if (!next) return null;
                return (
                  <line
                    key={node.participant.id}
                    x1={node.x}
                    y1={node.y}
                    x2={next.x}
                    y2={next.y}
                    stroke="#D4B16A"
                    strokeOpacity="0.45"
                    strokeWidth="0.4"
                    strokeDasharray="1.5 1.5"
                  />
                );
              })}
            </svg>

            {constellationNodes.map(({ participant, x, y }) => {
              const selected = highlightedId === participant.id;
              return (
                <button
                  key={participant.id}
                  type="button"
                  onClick={() => setHighlightedId(selected ? null : participant.id)}
                  aria-label={`Highlight ${participant.name}`}
                  style={{ left: `${x}%`, top: `${y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 cursor-pointer focus:outline-none"
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full border-2 font-serif text-xs font-bold transition-all ${
                      selected
                        ? 'scale-115 border-[#FFF8F0] bg-[#D4B16A] text-[#2D141C] shadow-[0_0_20px_rgba(212,177,106,0.9)]'
                        : 'border-[#D4B16A]/75 bg-[#A51F38] text-[#FFF8F0] hover:scale-105'
                    }`}
                  >
                    {participant.initials}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Invite Participant Form (Host Only) */}
          {isHost && isCloudMode ? (
            <Card className="lg:col-span-4 p-6 h-fit space-y-3">
              <Badge tone="gold">Cloud Circle</Badge>
              <h2 className="font-serif text-xl font-bold text-[#651D32]">
                Invite via Code
              </h2>
              <p className="text-xs leading-relaxed text-[#5C3E47]">
                Guests join your cloud circle with their own account using invitation code{' '}
                <strong className="font-mono text-[#651D32]">{event.inviteCode}</strong>.
                Direct guest adding is disabled in cloud mode so every participant owns their private profile and reveal.
              </p>
              <p className="text-xs leading-relaxed text-[#5C3E47]">
                To withdraw a participant safely (before or after matching), use the withdrawal controls on Event Details.
              </p>
              <div className="pt-1 flex flex-col gap-2">
                <Link to="/events/join">
                  <Button variant="secondary" size="sm" fullWidth>
                    Open Join by Code
                  </Button>
                </Link>
                <Link to={`/events/${event.id}`}>
                  <Button variant="outline" size="sm" fullWidth>
                    Manage Withdrawal in Event Details
                  </Button>
                </Link>
              </div>
            </Card>
          ) : isHost ? (
            <Card className="lg:col-span-4 p-6 h-fit space-y-4">
              <h2 className="font-serif text-xl font-bold text-[#651D32]">
                Invite a Guest
              </h2>
              <p className="text-xs text-[#5C3E47]">
                Share invitation code <strong className="font-mono text-[#651D32]">{event.inviteCode}</strong> or add a guest directly to your circle.
              </p>
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#A51F38]/40 bg-[#A51F38]/10 px-3 py-2 text-xs text-[#A51F38]"
              >
                {error}
              </div>
            )}
            <form onSubmit={handleAdd} className="space-y-3" noValidate>
              <div>
                <label htmlFor="part-name" className="block text-xs font-medium text-[#651D32] mb-1">
                  Full Name
                </label>
                <input
                  id="part-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Oliver Grant"
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3.5 py-2 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="part-email" className="block text-xs font-medium text-[#651D32] mb-1">
                  Email Address
                </label>
                <input
                  id="part-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="oliver@example.com"
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3.5 py-2 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                />
              </div>
              <Button type="submit" fullWidth>
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Add to Circle
              </Button>
            </form>
            </Card>
          ) : (
            <Card className="lg:col-span-4 p-6 h-fit space-y-3">
              <Badge tone="blush">Participant View</Badge>
              <h2 className="font-serif text-xl font-bold text-[#651D32]">
                Circle Members
              </h2>
              <p className="text-xs leading-relaxed text-[#5C3E47]">
                Only the event host can add or remove guests. Share code{' '}
                <strong className="font-mono text-[#651D32]">{event.inviteCode}</strong>{' '}
                with friends the host has invited, or update your own gift clues anytime.
              </p>
              <div className="pt-1 flex flex-col gap-2">
                <Link to="/preferences">
                  <Button variant="secondary" size="sm" fullWidth>
                    Update My Preferences
                  </Button>
                </Link>
                <Link to="/wishlist">
                  <Button variant="outline" size="sm" fullWidth>
                    Edit My Wishlist
                  </Button>
                </Link>
              </div>
            </Card>
          )}

          {/* Animated Guest Cards */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-serif text-xl font-bold text-[#651D32]">
                Guest List ({filtered.length})
              </h2>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#5C3E47]" aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Filter participants"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter by name or email..."
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#A51F38] focus:outline-none"
                />
              </div>
            </div>

            {filtered.length === 0 ? (
              <Card className="p-12 text-center space-y-2 border-dashed">
                <Users className="mx-auto h-8 w-8 text-[#D99AA8]" aria-hidden="true" />
                <p className="text-sm font-medium text-[#651D32]">No participants match</p>
                <p className="text-xs text-[#5C3E47]">
                  Try clearing your search or invite someone new.
                </p>
              </Card>
            ) : (
              <div className="space-y-3">
                <AnimatePresence initial={false}>
                  {filtered.map((p) => {
                    const isHighlighted = highlightedId === p.id;
                    return (
                      <motion.div
                        key={p.id}
                        layout
                        initial={{ opacity: 0, scale: 0.96, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, x: 16 }}
                        transition={{ duration: 0.25 }}
                      >
                        <InteractiveSpotlightCard
                          className={`p-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center ${
                            isHighlighted ? 'ring-2 ring-[#D4B16A] border-[#D4B16A]' : ''
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#651D32] to-[#A51F38] text-xs font-semibold text-[#FFF8F0] shadow-xs">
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

                          <div className="flex items-center gap-3">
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
                            {isHost && !isCloudMode && p.role !== 'host' &&
                              (confirmRemoveId === p.id ? (
                                <div className="flex items-center gap-1.5">
                                  <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={() => {
                                      removeParticipant(event.id, p.id);
                                      setConfirmRemoveId(null);
                                    }}
                                  >
                                    Confirm
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setConfirmRemoveId(null)}
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  aria-label={`Remove ${p.name}`}
                                  onClick={() => setConfirmRemoveId(p.id)}
                                  className="rounded-lg p-2 text-[#5C3E47] hover:bg-[#F3DDE1]/60 hover:text-[#A51F38] cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              ))}
                          </div>
                        </InteractiveSpotlightCard>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </SceneTransition>
    </AppLayout>
  );
};
