import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarHeart,
  ChevronRight,
  Clock,
  Gift,
  PlusCircle,
  Search,
  Snowflake,
  Sparkles,
  Star,
  UserPlus,
  Users,
} from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { AtmosphericBackdrop } from '../components/motion/AtmosphericBackdrop';
import { InteractiveSpotlightCard } from '../components/motion/InteractiveSpotlightCard';
import { SceneTransition } from '../components/motion/SceneTransition';
import { useDemoStore } from '../context/DemoStoreContext';
import type { EventStatus } from '../types/giftora';

export function getDaysUntil(dateStr: string, referenceDate: Date = new Date()): number {
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return 0;

  const targetLocal = new Date(year, month - 1, day);
  const todayLocal = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  const msPerDay = 1000 * 60 * 60 * 24;
  const diffDays = Math.round((targetLocal.getTime() - todayLocal.getTime()) / msPerDay);
  return Math.max(0, diffDays);
}

const STATUS_BADGE: Record<EventStatus, { label: string; tone: 'cherry' | 'gold' | 'pine' }> = {
  active: { label: 'Active Circle', tone: 'cherry' },
  upcoming: { label: 'Upcoming', tone: 'gold' },
  completed: { label: 'Completed', tone: 'pine' },
};

export const DashboardPage: React.FC = () => {
  const {
    user,
    events,
    wishlist,
    openedAdventDays,
    activities,
    getMyRoleInEvent,
    isCloudMode,
    cloudLoading,
    cloudError,
    refreshCloudEvents,
  } = useDemoStore();
  const navigate = useNavigate();

  const hostedCount = events.filter((e) => getMyRoleInEvent(e) === 'host').length;
  const joinedCount = events.filter((e) => getMyRoleInEvent(e) === 'member').length;

  const activeEvents = events.filter((e) => e.status === 'active');
  const upcomingEvents = events.filter((e) => e.status === 'upcoming');
  const completedEvents = events.filter((e) => e.status === 'completed');

  const nextExchange = [...activeEvents, ...upcomingEvents].sort((a, b) =>
    a.exchangeDate.localeCompare(b.exchangeDate)
  )[0];
  const daysToNext = nextExchange ? getDaysUntil(nextExchange.exchangeDate) : 0;

  return (
    <AppLayout>
      <SceneTransition className="space-y-6">
        {/* Santa's Kingdom Hero Banner */}
        <section className="relative overflow-hidden rounded-3xl border border-[#D4B16A]/55 bg-gradient-to-br from-[#2b0d17] via-[#5a182d] to-[#651D32] p-6 text-[#FFF8F0] shadow-[0_24px_54px_-16px_rgba(43,13,23,0.52)] sm:p-8">
          <AtmosphericBackdrop variant="kingdom" particleCount={18} />

          <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4">
              <motion.div
                whileHover={{ rotate: [0, -6, 6, 0], scale: 1.05 }}
                transition={{ duration: 0.45 }}
                className="flex h-15 w-15 shrink-0 items-center justify-center rounded-2xl border-2 border-[#D4B16A]/75 bg-gradient-to-br from-[#A51F38] to-[#651D32] font-serif text-xl font-bold text-[#FFF8F0] shadow-[0_0_24px_rgba(212,177,106,0.35)]"
              >
                {user.initials}
              </motion.div>
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#D4B16A]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Santa’s Kingdom
                </p>
                <h1 className="mt-1 font-serif text-3xl font-bold sm:text-4xl">
                  Season’s Greetings, {user.name.split(' ')[0]}
                </h1>
                <p className="mt-1 text-sm leading-relaxed text-[#F3DDE1]/90">
                  {user.tagline}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {/* Animated Countdown Medallion */}
              <motion.div
                animate={{ boxShadow: ['0 0 0 0px rgba(212,177,106,0.35)', '0 0 0 8px rgba(212,177,106,0)', '0 0 0 0px rgba(212,177,106,0.35)'] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                className="flex items-center gap-3 rounded-2xl border border-[#D4B16A]/60 bg-[#2b0d17]/55 px-4 py-2.5 backdrop-blur-xs"
              >
                <Clock className="h-5 w-5 text-[#D4B16A]" aria-hidden="true" />
                <div>
                  <p className="font-serif text-2xl font-bold leading-none text-[#FFF8F0]">
                    {daysToNext} {daysToNext === 1 ? 'Day' : 'Days'}
                  </p>
                  <p className="mt-0.5 text-[11px] uppercase tracking-wider text-[#D4B16A]">
                    Next Exchange
                  </p>
                </div>
              </motion.div>

              <div className="flex flex-wrap gap-2.5">
                <Button variant="gold" onClick={() => navigate('/events/create')}>
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  Create Secret Santa
                </Button>
                <Button
                  variant="outline"
                  className="border-[#F3DDE1]/40 bg-white/10 text-[#FFF8F0] hover:bg-white/20"
                  onClick={() => navigate('/events/join')}
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  Join Event
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Stats Row */}
        <section aria-label="Event Statistics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: 'Total Events',
              value: events.length,
              sub: `${activeEvents.length} active · ${upcomingEvents.length} upcoming`,
              icon: Users,
              tint: 'bg-[#651D32]/10 text-[#651D32]',
            },
            {
              label: 'Next Exchange',
              value: `${daysToNext} ${daysToNext === 1 ? 'Day' : 'Days'}`,
              sub: nextExchange ? nextExchange.name : 'No upcoming exchange',
              icon: Clock,
              tint: 'bg-[#A51F38]/10 text-[#A51F38]',
            },
            {
              label: 'Wishlist Wishes',
              value: wishlist.length,
              subLink: { label: 'Manage wishlist →', to: '/wishlist' },
              icon: Gift,
              tint: 'bg-[#D4B16A]/20 text-[#651D32]',
            },
            {
              label: 'Advent Doors',
              value: `${openedAdventDays.length} / 24`,
              subLink: { label: 'Open today’s door →', to: '/advent-calendar' },
              icon: CalendarHeart,
              tint: 'bg-[#82977B]/20 text-[#3f5239]',
            },
          ].map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.06 * idx, duration: 0.35 }}
              >
                <InteractiveSpotlightCard className="p-5 flex items-start justify-between gap-3 h-full">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#5C3E47]">
                      {stat.label}
                    </p>
                    <p className="mt-2 font-serif text-3xl font-bold leading-none text-[#651D32]">
                      {stat.value}
                    </p>
                    {stat.subLink ? (
                      <p className="mt-2 text-xs font-medium">
                        <Link to={stat.subLink.to} className="text-[#A51F38] hover:underline">
                          {stat.subLink.label}
                        </Link>
                      </p>
                    ) : (
                      <p className="mt-2 text-xs font-medium text-[#5C3E47] truncate">
                        {stat.sub}
                      </p>
                    )}
                  </div>
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${stat.tint}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                </InteractiveSpotlightCard>
              </motion.div>
            );
          })}
        </section>

        {/* Events & Sidebar */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Interactive Christmas Event Objects */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-bold text-[#651D32]">
                Your Secret Santa Circles
              </h2>
              <span className="text-xs font-medium text-[#5C3E47]">
                {hostedCount} hosting · {joinedCount} joined · {completedEvents.length} completed
              </span>
            </div>

            <div className="space-y-4">
              {isCloudMode && cloudError && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#A51F38]/40 bg-[#A51F38]/10 px-4 py-3 text-sm text-[#A51F38]"
                >
                  <span>{cloudError}</span>
                  <Button variant="outline" size="sm" onClick={() => void refreshCloudEvents()}>
                    Retry
                  </Button>
                </div>
              )}

              {isCloudMode && cloudLoading && events.length === 0 ? (
                <Card className="p-8 text-center text-sm text-[#5C3E47]">
                  Loading your Secret Santa circles…
                </Card>
              ) : events.length === 0 ? (
                <Card className="p-8 text-center space-y-3 border-dashed">
                  <p className="font-serif text-xl font-bold text-[#651D32]">
                    No Secret Santa circles yet
                  </p>
                  <p className="text-sm text-[#5C3E47]">
                    Create your first circle or join one with an invitation code.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    <Button size="sm" onClick={() => navigate('/events/create')}>
                      Create Event
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => navigate('/events/join')}>
                      Join with Code
                    </Button>
                  </div>
                </Card>
              ) : (
                events.map((ev, idx) => {
                const badge = STATUS_BADGE[ev.status];
                const myRole = getMyRoleInEvent(ev);
                const fillPct = Math.min(
                  100,
                  Math.round((ev.participants.length / Math.max(1, ev.participantLimit)) * 100)
                );
                const daysLeft = getDaysUntil(ev.exchangeDate);
                return (
                  <motion.div
                    key={ev.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 * idx, duration: 0.4 }}
                  >
                    <InteractiveSpotlightCard className="p-5 sm:p-6">
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div className="space-y-2 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone={badge.tone}>{badge.label}</Badge>
                            {myRole === 'host' ? (
                              <Badge tone="gold">Host</Badge>
                            ) : myRole === 'member' ? (
                              <Badge tone="blush">Participant</Badge>
                            ) : null}
                            {ev.matchingStatus === 'matched' && (
                              <Badge tone="pine">
                                <Sparkles className="h-3 w-3" aria-hidden="true" />
                                Matched
                              </Badge>
                            )}
                            <span className="text-xs font-medium text-[#5C3E47]">
                              Code: <strong className="text-[#651D32]">{ev.inviteCode}</strong>
                            </span>
                          </div>
                          <h3 className="font-serif text-2xl font-bold text-[#651D32]">
                            {ev.name}
                          </h3>
                          <p className="text-sm leading-relaxed text-[#5C3E47] line-clamp-2">
                            {ev.description}
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-row sm:flex-col items-center sm:items-end justify-between gap-2">
                          <span className="rounded-lg border border-[#D4B16A]/50 bg-[#F3DDE1]/55 px-3 py-1 text-xs font-semibold text-[#651D32]">
                            {ev.currency} {ev.budgetMin}–{ev.budgetMax}
                          </span>
                          <span className="text-xs font-medium text-[#5C3E47]">
                            {daysLeft === 0 ? ev.exchangeDate : `${daysLeft}d · ${ev.exchangeDate}`}
                          </span>
                        </div>
                      </div>

                      {/* Animated Circle Readiness Bar */}
                      <div className="mt-4 space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-medium text-[#5C3E47]">
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5 text-[#A51F38]" aria-hidden="true" />
                            {ev.participants.length} / {ev.participantLimit} participants gathered
                          </span>
                          <span className="text-[#651D32] font-semibold">{fillPct}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#F3DDE1]">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${fillPct}%` }}
                            transition={{ duration: 0.75, delay: 0.12 + idx * 0.08, ease: 'easeOut' }}
                            className="h-full rounded-full bg-gradient-to-r from-[#A51F38] via-[#651D32] to-[#D4B16A]"
                          />
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-[#D99AA8]/25 pt-4">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(`/events/${ev.id}`)}
                        >
                          Manage Event
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => navigate(`/reveal?event=${ev.id}`)}
                        >
                          {ev.matchingStatus === 'matched' ? 'Open Reveal' : 'Reveal'}
                        </Button>
                      </div>
                    </InteractiveSpotlightCard>
                  </motion.div>
                );
              }))}
            </div>
          </div>

          {/* Right Column: Prominent Quick Actions + Activity */}
          <div className="lg:col-span-5 xl:col-span-4 space-y-5">
            <Card className="p-5 sm:p-6 space-y-4 border-[#D4B16A]/55 bg-gradient-to-b from-white to-[#F3DDE1]/35">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-bold text-[#651D32]">
                  Gift Quick Actions
                </h2>
                <Sparkles className="h-4 w-4 text-[#D4B16A]" aria-hidden="true" />
              </div>
              <div className="space-y-2.5">
                {[
                  {
                    title: 'Update Gift Preferences',
                    sub: 'Colors, hobbies & gift clues',
                    to: '/preferences',
                    icon: Sparkles,
                    badgeClass: 'bg-[#A51F38]/10 text-[#A51F38]',
                  },
                  {
                    title: 'Consult Gift Detective',
                    sub: 'Rule-based gift scoring',
                    to: '/gift-detective',
                    icon: Search,
                    badgeClass: 'bg-[#D4B16A]/20 text-[#651D32]',
                  },
                  {
                    title: 'Explore Constellation',
                    sub: 'View your twilight circle',
                    to: '/constellation',
                    icon: Star,
                    badgeClass: 'bg-[#651D32]/10 text-[#651D32]',
                  },
                  {
                    title: 'Shake 3D Snow Globe',
                    sub: 'Customize your winter keepsake',
                    to: '/snow-globe',
                    icon: Snowflake,
                    badgeClass: 'bg-[#82977B]/20 text-[#3f5239]',
                  },
                ].map((action) => {
                  const Icon = action.icon;
                  return (
                    <motion.button
                      key={action.to}
                      type="button"
                      whileHover={{ x: 4 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                      onClick={() => navigate(action.to)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#D99AA8]/45 bg-white px-4 py-3 text-left transition-colors hover:border-[#A51F38] hover:shadow-xs cursor-pointer"
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${action.badgeClass}`}>
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-[#651D32]">
                            {action.title}
                          </span>
                          <span className="block text-xs text-[#5C3E47] truncate">
                            {action.sub}
                          </span>
                        </span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#5C3E47]" aria-hidden="true" />
                    </motion.button>
                  );
                })}
              </div>
            </Card>

            <Card className="p-5 sm:p-6 space-y-4">
              <h2 className="font-serif text-xl font-bold text-[#651D32]">
                Recent Activity
              </h2>
              <div className="space-y-3.5">
                {activities.slice(0, 5).map((act) => (
                  <div
                    key={act.id}
                    className="border-l-2 border-[#D4B16A] pl-3.5 space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#651D32]">{act.title}</p>
                      <span className="text-xs font-medium text-[#5C3E47] shrink-0">
                        {act.timestamp}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#5C3E47]">
                      {act.description}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </SceneTransition>
    </AppLayout>
  );
};
