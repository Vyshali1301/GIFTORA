import React, { useState } from 'react';
import { CalendarHeart, Lock, Sparkles } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { DemoBanner } from '../components/ui/DemoBanner';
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
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <Badge tone="cherry">24 Days of Warmth</Badge>
            <h1 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
              GIFTORA Advent Calendar
            </h1>
            <p className="text-sm text-[#6E4F58]">
              Unseal each unlocked December door for a daily reflection and cozy gifting ritual.
            </p>
          </div>
          <span className="text-sm font-semibold text-[#651D32]">
            {openedAdventDays.length} / 24 Doors Opened
          </span>
        </div>

        <DemoBanner message="Days 1–18 are unlocked for today's demo (December 18). Door state is stored locally in your browser." />

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {INITIAL_ADVENT_DOORS.map((door) => {
              const isOpened = openedAdventDays.includes(door.day);
              const isUnlocked = door.unlockedByDemoDate;
              const isSelected = selectedDoor?.day === door.day;

              return (
                <button
                  key={door.day}
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => handleDoorClick(door)}
                  aria-label={
                    !isUnlocked
                      ? `Day ${door.day} locked`
                      : isOpened
                      ? `Day ${door.day} opened: ${door.title}`
                      : `Open Day ${door.day}`
                  }
                  className={`relative flex aspect-square flex-col items-center justify-center rounded-2xl border p-2 transition-all ${
                    !isUnlocked
                      ? 'border-[#D99AA8]/30 bg-[#F3DDE1]/25 text-[#6E4F58]/50 cursor-not-allowed'
                      : isOpened
                      ? 'border-[#D4B16A] bg-gradient-to-br from-[#651D32] to-[#A51F38] text-[#FFF8F0] shadow-sm cursor-pointer'
                      : 'border-[#D4B16A]/60 bg-white text-[#651D32] hover:-translate-y-0.5 hover:border-[#A51F38] hover:shadow-md cursor-pointer'
                  } ${isSelected ? 'ring-2 ring-[#D4B16A] ring-offset-2 ring-offset-[#FFF8F0]' : ''}`}
                >
                  <span className="font-serif text-2xl font-bold">{door.day}</span>
                  <span className="mt-1 text-[10px] font-medium uppercase tracking-wider">
                    {!isUnlocked ? (
                      <Lock className="h-3 w-3" aria-hidden="true" />
                    ) : isOpened ? (
                      <Sparkles className="h-3 w-3 text-[#D4B16A]" aria-hidden="true" />
                    ) : (
                      'Unseal'
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-4">
            <Card className="p-6 sm:p-7 space-y-4 sticky top-24 bg-gradient-to-b from-white to-[#F3DDE1]/30">
              {selectedDoor ? (
                <>
                  <div className="flex items-center justify-between">
                    <Badge tone="gold">December {selectedDoor.day}</Badge>
                    <CalendarHeart className="h-5 w-5 text-[#A51F38]" aria-hidden="true" />
                  </div>
                  <h2 className="font-serif text-2xl font-bold text-[#651D32]">
                    {selectedDoor.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-[#6E4F58] italic">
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
                <p className="text-sm text-[#6E4F58]">
                  Select an unlocked Advent door to read today’s message.
                </p>
              )}
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
