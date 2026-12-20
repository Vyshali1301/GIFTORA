import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarHeart, Lock, Sparkles } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { AtmosphericBackdrop } from '../components/motion/AtmosphericBackdrop';
import { SceneTransition } from '../components/motion/SceneTransition';
import { useDemoStore } from '../context/DemoStoreContext';
import { INITIAL_ADVENT_DOORS } from '../data/mockData';
import type { AdventDoor } from '../types/giftora';

export const AdventCalendarPage: React.FC = () => {
  const { openedAdventDays, openAdventDay } = useDemoStore();
  const [selectedDoor, setSelectedDoor] = useState<AdventDoor | null>(
    INITIAL_ADVENT_DOORS.find((d) => d.day === 18) ?? null
  );

  const handleDoorClick = (door: AdventDoor) => {
    if (!door.unlockedByDemoDate) return;
    openAdventDay(door.day);
    setSelectedDoor(door);
  };

  return (
    <AppLayout>
      <SceneTransition className="space-y-6">
        {/* Magical Countdown Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-[#D4B16A]/55 bg-gradient-to-br from-[#2b0d17] via-[#54172b] to-[#651D32] p-6 sm:p-8 text-[#FFF8F0] shadow-[0_20px_48px_-16px_rgba(43,13,23,0.45)]">
          <AtmosphericBackdrop variant="kingdom" particleCount={14} />
          <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#D4B16A]">
                <CalendarHeart className="h-3.5 w-3.5" aria-hidden="true" />
                24 Days of Warmth
              </p>
              <h1 className="font-serif text-3xl font-bold sm:text-4xl">
                GIFTORA Advent Calendar
              </h1>
              <p className="text-sm text-[#F3DDE1]/85">
                Unseal each unlocked December window for a daily reflection and cozy gifting ritual.
              </p>
            </div>
            <div className="rounded-2xl border border-[#D4B16A]/50 bg-[#240a13]/60 px-4 py-2.5 text-center shrink-0">
              <p className="font-serif text-2xl font-bold text-[#D4B16A] leading-none">
                {openedAdventDays.length} / 24
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-wider text-[#F3DDE1]/80">
                Windows Opened
              </p>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* 3D-Flipping Christmas Windows */}
          <div className="lg:col-span-8 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {INITIAL_ADVENT_DOORS.map((door) => {
              const isOpened = openedAdventDays.includes(door.day);
              const isUnlocked = door.unlockedByDemoDate;
              const isSelected = selectedDoor?.day === door.day;

              return (
                <motion.button
                  key={door.day}
                  type="button"
                  disabled={!isUnlocked}
                  whileHover={isUnlocked ? { scale: 1.05, rotateY: isOpened ? 0 : -10 } : undefined}
                  whileTap={isUnlocked ? { scale: 0.95 } : undefined}
                  onClick={() => handleDoorClick(door)}
                  style={{ perspective: 700 }}
                  aria-label={
                    !isUnlocked
                      ? `Day ${door.day} locked`
                      : isOpened
                      ? `Day ${door.day} opened: ${door.title}`
                      : `Open Day ${door.day}`
                  }
                  className={`relative flex aspect-square flex-col items-center justify-center rounded-2xl border p-2 transition-all ${
                    !isUnlocked
                      ? 'border-[#D99AA8]/30 bg-[#F3DDE1]/25 text-[#5C3E47]/50 cursor-not-allowed'
                      : isOpened
                      ? 'border-[#D4B16A] bg-gradient-to-br from-[#651D32] to-[#A51F38] text-[#FFF8F0] shadow-[0_0_20px_-6px_rgba(212,177,106,0.55)] cursor-pointer'
                      : 'border-[#D4B16A]/65 bg-white text-[#651D32] hover:border-[#A51F38] hover:shadow-md cursor-pointer'
                  } ${isSelected ? 'ring-2 ring-[#D4B16A] ring-offset-2 ring-offset-[#FFF8F0]' : ''}`}
                >
                  <span className="font-serif text-2xl font-bold">{door.day}</span>
                  <span className="mt-1 text-[10px] font-medium uppercase tracking-wider">
                    {!isUnlocked ? (
                      <Lock className="h-3 w-3" aria-hidden="true" />
                    ) : isOpened ? (
                      <Sparkles className="h-3 w-3 text-[#D4B16A]" aria-hidden="true" />
                    ) : (
                      'Open'
                    )}
                  </span>
                </motion.button>
              );
            })}
          </div>

          <div className="lg:col-span-4">
            <motion.div
              key={selectedDoor?.day ?? 'none'}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
            >
              <Card className="p-6 sm:p-7 space-y-4 lg:sticky lg:top-24 bg-gradient-to-b from-white to-[#F3DDE1]/35 border-[#D4B16A]/50">
                {selectedDoor ? (
                  <>
                    <div className="flex items-center justify-between">
                      <Badge tone="gold">December {selectedDoor.day}</Badge>
                      <CalendarHeart className="h-5 w-5 text-[#A51F38]" aria-hidden="true" />
                    </div>
                    <h2 className="font-serif text-2xl font-bold text-[#651D32]">
                      {selectedDoor.title}
                    </h2>
                    <p className="text-sm leading-relaxed text-[#5C3E47] italic">
                      “{selectedDoor.message}”
                    </p>
                    <div className="rounded-xl border border-[#D4B16A]/45 bg-[#FFF8F0] p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#A51F38]">
                        Today’s Activity
                      </p>
                      <p className="mt-1 text-sm text-[#2D141C]">{selectedDoor.activity}</p>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-[#5C3E47]">
                    Select an unlocked Advent window to read today’s message.
                  </p>
                )}
              </Card>
            </motion.div>
          </div>
        </div>
      </SceneTransition>
    </AppLayout>
  );
};
