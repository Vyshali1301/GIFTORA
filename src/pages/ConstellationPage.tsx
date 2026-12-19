import React, { useMemo, useState } from 'react';
import { ShieldCheck, Sparkles, Star } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { DemoBanner } from '../components/ui/DemoBanner';
import { useDemoStore } from '../context/DemoStoreContext';
import type { Participant } from '../types/giftora';

interface StarNode {
  participant: Participant;
  x: number;
  y: number;
}

export const ConstellationPage: React.FC = () => {
  const { events } = useDemoStore();
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id ?? '');
  const selectedEvent = events.find((e) => e.id === selectedEventId) ?? events[0];
  const [activeId, setActiveId] = useState<string | null>(
    selectedEvent?.participants[0]?.id ?? null
  );

  // Arrange participant stars deterministically in alphabetical order around a festive twilight arc.
  // Lines ONLY connect adjacent stars in alphabetical order — NEVER Secret Santa assignments.
  const starNodes = useMemo<StarNode[]>(() => {
    if (!selectedEvent) return [];
    const sorted = [...selectedEvent.participants].sort((a, b) =>
      a.name.localeCompare(b.name)
    );
    const count = sorted.length;
    return sorted.map((participant, idx) => {
      const angle = (idx / Math.max(count, 1)) * Math.PI * 2 - Math.PI / 2;
      const rx = count <= 3 ? 28 : 34;
      const ry = count <= 3 ? 24 : 30;
      const wobble = (idx % 2 === 0 ? 1 : -1) * 3.5;
      return {
        participant,
        x: 50 + Math.cos(angle) * rx,
        y: 50 + Math.sin(angle) * ry + wobble,
      };
    });
  }, [selectedEvent]);

  const activeParticipant =
    starNodes.find((n) => n.participant.id === activeId)?.participant ??
    starNodes[0]?.participant ??
    null;

  // Background ambient twinkle stars (purely decorative)
  const bgStars = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: `${6 + ((i * 29) % 88)}%`,
        top: `${8 + ((i * 17) % 84)}%`,
        size: i % 4 === 0 ? 3 : 2,
        opacity: 0.25 + ((i * 13) % 50) / 100,
      })),
    []
  );

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <Badge tone="gold">
              <Star className="h-3.5 w-3.5" aria-hidden="true" />
              Interactive Participant Sky
            </Badge>
            <h1 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
              Secret Christmas Constellation
            </h1>
            <p className="text-sm text-[#5C3E47]">
              Every member of your circle shines as a star in the GIFTORA twilight sky.
            </p>
          </div>

          {events.length > 0 && (
            <select
              aria-label="Select event for constellation"
              value={selectedEvent?.id ?? ''}
              onChange={(e) => {
                setSelectedEventId(e.target.value);
                const nextEv = events.find((ev) => ev.id === e.target.value);
                setActiveId(nextEv?.participants[0]?.id ?? null);
              }}
              className="rounded-xl border border-[#D99AA8]/60 bg-white px-4 py-2 text-sm text-[#651D32] focus:border-[#A51F38] focus:outline-none"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <DemoBanner
          title="Zero Assignment Exposure"
          message="Constellation lines connect participants strictly in alphabetical order for visual beauty—Secret Santa assignments are NEVER encoded or revealed here."
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Interactive Twilight Starfield */}
          <div className="lg:col-span-8">
            <div className="relative h-[380px] sm:h-[460px] w-full overflow-hidden rounded-3xl border-2 border-[#D4B16A]/55 bg-gradient-to-b from-[#2b0d17] via-[#4a1627] to-[#651D32] shadow-[0_24px_56px_-16px_rgba(101,29,50,0.5)]">
              {/* Ambient decorative stars */}
              {bgStars.map((st) => (
                <span
                  key={st.id}
                  aria-hidden="true"
                  style={{
                    left: st.left,
                    top: st.top,
                    width: `${st.size}px`,
                    height: `${st.size}px`,
                    opacity: st.opacity,
                  }}
                  className="absolute rounded-full bg-[#FFF8F0] animate-shimmer-soft"
                />
              ))}

              {/* Decorative Alphabetical Constellation Lines */}
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                {starNodes.map((node, i) => {
                  const next = starNodes[(i + 1) % starNodes.length];
                  if (!next || starNodes.length < 2) return null;
                  return (
                    <line
                      key={`${node.participant.id}-${next.participant.id}`}
                      x1={node.x}
                      y1={node.y}
                      x2={next.x}
                      y2={next.y}
                      stroke="#D4B16A"
                      strokeOpacity="0.38"
                      strokeWidth="0.35"
                      strokeDasharray="1.2 1.2"
                    />
                  );
                })}
              </svg>

              {/* Clickable Participant Star Nodes */}
              {starNodes.map(({ participant, x, y }) => {
                const isActive = activeParticipant?.id === participant.id;
                return (
                  <button
                    key={participant.id}
                    type="button"
                    onClick={() => setActiveId(participant.id)}
                    aria-label={`View public info for ${participant.name}`}
                    style={{ left: `${x}%`, top: `${y}%` }}
                    className="group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1.5 focus:outline-none cursor-pointer"
                  >
                    <span
                      className={`flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border-2 font-serif text-sm font-bold transition-all duration-300 ${
                        isActive
                          ? 'scale-110 border-[#FFF8F0] bg-[#D4B16A] text-[#2D141C] shadow-[0_0_28px_rgba(212,177,106,0.9)]'
                          : 'border-[#D4B16A]/75 bg-[#A51F38]/90 text-[#FFF8F0] group-hover:scale-105 group-hover:border-[#FFF8F0]'
                      }`}
                    >
                      {participant.initials}
                    </span>
                    <span className="rounded-full bg-[#2b0d17]/80 px-2.5 py-0.5 text-[11px] font-medium text-[#FFF8F0] whitespace-nowrap backdrop-blur-xs">
                      {participant.name.split(' ')[0]}
                    </span>
                  </button>
                );
              })}

              <div className="pointer-events-none absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full border border-[#D4B16A]/45 bg-[#2b0d17]/75 px-3 py-1 text-xs text-[#F3DDE1]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#D4B16A]" aria-hidden="true" />
                Public circle view · Assignments hidden
              </div>
            </div>
          </div>

          {/* Public Participant Inspector */}
          <div className="lg:col-span-4">
            <Card className="p-6 space-y-5 h-full flex flex-col justify-between bg-gradient-to-b from-white to-[#F3DDE1]/30">
              {activeParticipant ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3.5 border-b border-[#D99AA8]/30 pb-4">
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#651D32] font-serif text-xl font-bold text-[#D4B16A]">
                      {activeParticipant.initials}
                    </span>
                    <div>
                      <h2 className="font-serif text-2xl font-bold text-[#651D32]">
                        {activeParticipant.name}
                      </h2>
                      <p className="text-xs text-[#5C3E47] capitalize">
                        {activeParticipant.role} · {activeParticipant.status.replace('-', ' ')}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-sm text-[#5C3E47]">
                    {activeParticipant.city && (
                      <p>
                        <strong className="text-[#651D32]">City:</strong>{' '}
                        {activeParticipant.city}
                      </p>
                    )}
                    <p>
                      <strong className="text-[#651D32]">Participation:</strong>{' '}
                      {activeParticipant.status === 'preferences-set'
                        ? 'Gift preferences ready'
                        : activeParticipant.status === 'joined'
                        ? 'Joined circle'
                        : 'Invitation pending'}
                    </p>
                    <p>
                      <strong className="text-[#651D32]">Circle:</strong>{' '}
                      {selectedEvent?.name}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-[#5C3E47]">Select a star to inspect a member.</p>
              )}

              <div className="rounded-xl border border-[#D4B16A]/45 bg-[#FFF8F0] p-3.5 text-xs text-[#5C3E47] flex items-start gap-2">
                <Sparkles className="h-4 w-4 shrink-0 text-[#A51F38] mt-0.5" aria-hidden="true" />
                <span>
                  Click any star to view public circle details. No giver-to-receiver
                  Secret Santa pairings are ever shown here.
                </span>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
