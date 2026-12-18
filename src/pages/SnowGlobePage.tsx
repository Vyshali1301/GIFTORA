import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Gift, Snowflake, Sparkles, TreePine } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DemoBanner } from '../components/ui/DemoBanner';
import { useDemoStore } from '../context/DemoStoreContext';

const SNOW_PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${8 + ((i * 19) % 84)}%`,
  delay: `${(i % 6) * 0.45}s`,
  duration: `${3.2 + (i % 4) * 0.7}s`,
  size: i % 3 === 0 ? 'h-2 w-2' : 'h-1.5 w-1.5',
}));

export const SnowGlobePage: React.FC = () => {
  const { user } = useDemoStore();
  const [greeting, setGreeting] = useState(
    `Warmest Winter Wishes, ${user.name.split(' ')[0]}`
  );
  const [shaking, setShaking] = useState(false);
  const [snowBurst, setSnowBurst] = useState(true);

  const handleShake = () => {
    setShaking(true);
    setSnowBurst(true);
    setTimeout(() => setShaking(false), 750);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="space-y-2">
          <Badge tone="gold">Phase 1 2D/CSS Keepsake</Badge>
          <h1 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
            Personalized Snow Globe
          </h1>
          <p className="text-sm text-[#6E4F58]">
            Shake the snow globe and customize your winter greeting. Full 3D WebGL
            experience arrives in Phase 2.
          </p>
        </div>

        <DemoBanner message="This is a Phase 1 2D/CSS snow globe preview. The interactive 3D snow globe will be crafted in Day 2, Phase 2." />

        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Snow Globe Visual */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <motion.div
              animate={
                shaking
                  ? { rotate: [0, -6, 6, -4, 4, 0], y: [0, -6, 2, -4, 0] }
                  : {}
              }
              transition={{ duration: 0.7 }}
              className="flex flex-col items-center"
            >
              {/* Glass Sphere */}
              <div className="relative h-72 w-72 sm:h-84 sm:w-84 overflow-hidden rounded-full border-4 border-[#D4B16A]/70 bg-gradient-to-b from-[#3d1220] via-[#651D32] to-[#8a2a42] shadow-[0_24px_60px_-15px_rgba(101,29,50,0.45),inset_0_0_40px_rgba(255,248,240,0.18)]">
                {/* Stars */}
                <Sparkles
                  className="absolute left-14 top-12 h-4 w-4 text-[#D4B16A] animate-shimmer-soft"
                  aria-hidden="true"
                />
                <Sparkles
                  className="absolute right-16 top-16 h-3.5 w-3.5 text-[#FFF8F0]/80 animate-shimmer-soft"
                  aria-hidden="true"
                />

                {/* Snow Particles */}
                {snowBurst &&
                  SNOW_PARTICLES.map((p) => (
                    <span
                      key={p.id}
                      aria-hidden="true"
                      style={
                        {
                          left: p.left,
                          '--snow-delay': p.delay,
                          '--snow-duration': p.duration,
                        } as React.CSSProperties
                      }
                      className={`animate-snow-particle absolute -top-2 rounded-full bg-[#FFF8F0]/90 ${p.size}`}
                    />
                  ))}

                {/* Village & Tree Scene */}
                <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
                  <div className="flex items-end gap-3 pb-2">
                    <TreePine className="h-16 w-16 text-[#82977B]" aria-hidden="true" />
                    <div className="flex flex-col items-center">
                      <div className="h-8 w-12 rounded-t-lg bg-[#FFF8F0] border border-[#D4B16A]/60 flex items-center justify-center">
                        <span className="h-3 w-3 rounded-xs bg-[#D4B16A]" />
                      </div>
                    </div>
                    <Gift className="h-9 w-9 text-[#D4B16A]" aria-hidden="true" />
                    <TreePine className="h-12 w-12 text-[#82977B]/90" aria-hidden="true" />
                  </div>
                  {/* Snowy Mound */}
                  <div className="h-12 w-full rounded-t-[50%] bg-gradient-to-b from-[#FFF8F0] to-[#F3DDE1]" />
                </div>
              </div>

              {/* Brass & Burgundy Pedestal */}
              <div className="-mt-4 w-56 rounded-b-3xl rounded-t-xl border-2 border-[#D4B16A]/70 bg-gradient-to-b from-[#651D32] to-[#3f111f] px-5 py-4 text-center shadow-lg">
                <p className="font-serif text-base font-semibold text-[#D4B16A] truncate">
                  {greeting || 'Every Gift Has a Story'}
                </p>
                <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-[#F3DDE1]/70">
                  GIFTORA · 2026
                </p>
              </div>
            </motion.div>
          </div>

          {/* Controls */}
          <Card className="lg:col-span-5 p-6 sm:p-7 space-y-5">
            <h2 className="font-serif text-2xl font-bold text-[#651D32]">
              Customize Your Keepsake
            </h2>

            <div>
              <label htmlFor="globe-greeting" className="block text-xs font-medium text-[#651D32] mb-1.5">
                Plaque Greeting
              </label>
              <input
                id="globe-greeting"
                type="text"
                maxLength={42}
                value={greeting}
                onChange={(e) => setGreeting(e.target.value)}
                className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-3">
              <Button size="lg" onClick={handleShake}>
                <Snowflake className="h-4 w-4" aria-hidden="true" />
                Shake Snow Globe
              </Button>
              <Button
                variant="outline"
                onClick={() => setSnowBurst((v) => !v)}
              >
                {snowBurst ? 'Pause Snowfall' : 'Resume Snowfall'}
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
};
