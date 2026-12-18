import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
  UserPlus,
  Users,
} from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DemoBanner } from '../components/ui/DemoBanner';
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
  const { user, events, wishlist, openedAdventDays, activities } = useDemoStore();
  const navigate = useNavigate();

  const activeEvents = events.filter((e) => e.status === 'active');
  const upcomingEvents = events.filter((e) => e.status === 'upcoming');
  const completedEvents = events.filter((e) => e.status === 'completed');

  const nextExchange = [...activeEvents, ...upcomingEvents].sort((a, b) =>
    a.exchangeDate.localeCompare(b.exchangeDate)
  )[0];
  const daysToNext = nextExchange ? getDaysUntil(nextExchange.exchangeDate) : 0;

  return (
    <AppLayout>
      <div className="space-y-6">
        <DemoBanner message="All events, countdowns, and activity below are stored locally in your browser for Phase 1 preview." />

        {/* Personalized Hero Welcome */}
        <section className="relative overflow-hidden rounded-3xl border border-[#D4B16A]/45 bg-gradient-to-br from-[#651D32] via-[#651D32] to-[#4f1526] p-6 text-[#FFF8F0] shadow-[0_20px_44px_-16px_rgba(101,29,50,0.4)] sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-[#D4B16A]/15 blur-2xl"
          />
          <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#D4B16A]/60 bg-[#A51F38] font-serif text-xl font-bold text-[#FFF8F0]">
                {user.initials}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D4B16A]">
                  Welcome Back to the Village
                </p>
                <h1 className="mt-1 font-serif text-3xl font-bold sm:text-4xl">
                  Season’s Greetings, {user.name.split(' ')[0]}
                </h1>
                <p className="mt-1 text-sm leading-relaxed text-[#F3DDE1]/90">
                  {user.tagline}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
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
        </section>

        {/* Stats & Countdown Row */}
        <section aria-label="Event Statistics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card className="p-5 flex items-start justify-between gap-3 border-[#D4B16A]/45">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5C3E47]">
                Next Exchange
              </p>
              <p className="mt-2 font-serif text-3xl font-bold leading-none text-[#651D32]">
                {daysToNext} {daysToNext === 1 ? 'Day' : 'Days'}
              </p>
              <p className="mt-2 text-xs font-medium text-[#5C3E47] truncate">
                {nextExchange ? nextExchange.name : 'No upcoming exchange'}
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#A51F38]/10 text-[#A51F38]">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
          </Card>

          <Card className="p-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5C3E47]">
                Demo Events
              </p>
              <p className="mt-2 font-serif text-3xl font-bold leading-none text-[#651D32]">
                {events.length}
              </p>
              <p className="mt-2 text-xs font-medium text-[#5C3E47]">
                {activeEvents.length} active · {upcomingEvents.length} upcoming
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#651D32]/10 text-[#651D32]">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
          </Card>

          <Card className="p-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5C3E47]">
                Wishlist Wishes
              </p>
              <p className="mt-2 font-serif text-3xl font-bold leading-none text-[#651D32]">
                {wishlist.length}
              </p>
              <p className="mt-2 text-xs font-medium">
                <Link to="/wishlist" className="text-[#A51F38] hover:underline">
                  Manage wishlist →
                </Link>
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4B16A]/20 text-[#651D32]">
              <Gift className="h-5 w-5" aria-hidden="true" />
            </span>
          </Card>

          <Card className="p-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5C3E47]">
                Advent Doors
              </p>
              <p className="mt-2 font-serif text-3xl font-bold leading-none text-[#651D32]">
                {openedAdventDays.length} / 24
              </p>
              <p className="mt-2 text-xs font-medium">
                <Link to="/advent-calendar" className="text-[#A51F38] hover:underline">
                  Open today’s door →
                </Link>
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#82977B]/20 text-[#3f5239]">
              <CalendarHeart className="h-5 w-5" aria-hidden="true" />
            </span>
          </Card>
        </section>

        {/* Events & Sidebar */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Events List */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-bold text-[#651D32]">
                Your Secret Santa Circles
              </h2>
              <span className="text-xs font-medium text-[#5C3E47]">
                {completedEvents.length} completed
              </span>
            </div>

            <div className="space-y-4">
              {events.map((ev) => {
                const badge = STATUS_BADGE[ev.status];
                return (
                  <Card key={ev.id} hoverable className="p-5 sm:p-6">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="space-y-2 min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <Badge tone={badge.tone}>{badge.label}</Badge>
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
                        <span className="rounded-lg border border-[#D99AA8]/40 bg-[#F3DDE1]/55 px-3 py-1 text-xs font-semibold text-[#651D32]">
                          {ev.currency} {ev.budgetMin}–{ev.budgetMax}
                        </span>
                        <span className="text-xs font-medium text-[#5C3E47]">
                          Exchange: {ev.exchangeDate}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#D99AA8]/25 pt-4">
                      <div className="flex items-center gap-2 text-xs font-medium text-[#5C3E47]">
                        <Users className="h-4 w-4 text-[#A51F38]" aria-hidden="true" />
                        <span>
                          {ev.participants.length} / {ev.participantLimit} participants
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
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
                          onClick={() => navigate('/reveal')}
                        >
                          Reveal Preview
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Right Column: Prominent Quick Actions + Activity */}
          <div className="lg:col-span-5 xl:col-span-4 space-y-5">
            <Card className="p-5 sm:p-6 space-y-4 border-[#D4B16A]/50 bg-gradient-to-b from-white to-[#F3DDE1]/30">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-bold text-[#651D32]">
                  Gift Quick Actions
                </h2>
                <Sparkles className="h-4 w-4 text-[#D4B16A]" aria-hidden="true" />
              </div>
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => navigate('/preferences')}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#D99AA8]/45 bg-white px-4 py-3 text-left transition-all hover:border-[#A51F38] hover:shadow-xs cursor-pointer"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#A51F38]/10 text-[#A51F38]">
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-[#651D32]">
                        Update Gift Preferences
                      </span>
                      <span className="block text-xs text-[#5C3E47] truncate">
                        Colors, hobbies &amp; gift clues
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#5C3E47]" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/gift-detective')}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#D99AA8]/45 bg-white px-4 py-3 text-left transition-all hover:border-[#A51F38] hover:shadow-xs cursor-pointer"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D4B16A]/20 text-[#651D32]">
                      <Search className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-[#651D32]">
                        Consult AI Gift Detective
                      </span>
                      <span className="block text-xs text-[#5C3E47] truncate">
                        Browse curated demo gift ideas
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#5C3E47]" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/snow-globe')}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#D99AA8]/45 bg-white px-4 py-3 text-left transition-all hover:border-[#82977B] hover:shadow-xs cursor-pointer"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#82977B]/20 text-[#3f5239]">
                      <Snowflake className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-[#651D32]">
                        Shake Snow Globe
                      </span>
                      <span className="block text-xs text-[#5C3E47] truncate">
                        Customize your winter keepsake
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#5C3E47]" aria-hidden="true" />
                </button>
              </div>
            </Card>

            <Card className="p-5 sm:p-6 space-y-4">
              <h2 className="font-serif text-xl font-bold text-[#651D32]">
                Recent Demo Activity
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
      </div>
    </AppLayout>
  );
};
