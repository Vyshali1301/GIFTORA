import React, { Suspense, lazy, useState } from 'react';
import { motion } from 'framer-motion';
import { Gift, RotateCw, Snowflake, Sparkles, TreePine } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { AtmosphericBackdrop } from '../components/motion/AtmosphericBackdrop';
import { SceneTransition } from '../components/motion/SceneTransition';
import { useDemoStore } from '../context/DemoStoreContext';
import { WebGLBoundary, usePrefersReducedMotion } from '../components/three/WebGLBoundary';

const SnowGlobeScene3D = lazy(() => import('../components/three/SnowGlobeScene3D'));

const SNOW_PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${8 + ((i * 19) % 84)}%`,
  delay: `${(i % 6) * 0.45}s`,
  duration: `${3.2 + (i % 4) * 0.7}s`,
  size: i % 3 === 0 ? 'h-2 w-2' : 'h-1.5 w-1.5',
}));

export const SnowGlobePage: React.FC = () => {
  const { user } = useDemoStore();
  const reducedMotion = usePrefersReducedMotion();
  const [greeting, setGreeting] = useState(
    `Warmest Winter Wishes, ${user.name.split(' ')[0]}`
  );
  const [shaking, setShaking] = useState(false);
  const [shakeCount, setShakeCount] = useState(0);
  const [snowBurst, setSnowBurst] = useState(true);

  const handleShake = () => {
    setShaking(true);
    setSnowBurst(true);
    setShakeCount((c) => c + 1);
    setTimeout(() => setShaking(false), 750);
  };

  const fallbackGlobe = (
    <motion.div
      animate={
        shaking && !reducedMotion
          ? { rotate: [0, -6, 6, -4, 4, 0], y: [0, -6, 2, -4, 0] }
          : {}
      }
      transition={{ duration: 0.7 }}
      className="flex flex-col items-center"
    >
      <div className="relative h-72 w-72 sm:h-84 sm:w-84 overflow-hidden rounded-full border-4 border-[#D4B16A]/70 bg-gradient-to-b from-[#3d1220] via-[#651D32] to-[#8a2a42] shadow-[0_24px_60px_-15px_rgba(101,29,50,0.45),inset_0_0_40px_rgba(255,248,240,0.18)]">
        <Sparkles className="absolute left-14 top-12 h-4 w-4 text-[#D4B16A] animate-shimmer-soft" aria-hidden="true" />
        <Sparkles className="absolute right-16 top-16 h-3.5 w-3.5 text-[#FFF8F0]/80 animate-shimmer-soft" aria-hidden="true" />
        {snowBurst &&
          SNOW_PARTICLES.map((p) => (
            <span
              key={p.id}
              aria-hidden="true"
              style={{ left: p.left, '--snow-delay': p.delay, '--snow-duration': p.duration } as React.CSSProperties}
              className={`animate-snow-particle absolute -top-2 rounded-full bg-[#FFF8F0]/90 ${p.size}`}
            />
          ))}
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
          <div className="flex items-end gap-3 pb-2">
            <TreePine className="h-16 w-16 text-[#82977B]" aria-hidden="true" />
            <div className="h-8 w-12 rounded-t-lg bg-[#FFF8F0] border border-[#D4B16A]/60 flex items-center justify-center">
              <span className="h-3 w-3 rounded-xs bg-[#D4B16A]" />
            </div>
            <Gift className="h-9 w-9 text-[#D4B16A]" aria-hidden="true" />
            <TreePine className="h-12 w-12 text-[#82977B]/90" aria-hidden="true" />
          </div>
          <div className="h-12 w-full rounded-t-[50%] bg-gradient-to-b from-[#FFF8F0] to-[#F3DDE1]" />
        </div>
      </div>
    </motion.div>
  );

  return (
    <AppLayout>
      <SceneTransition className="space-y-6">
        <div className="space-y-2">
          <Badge tone="gold">Interactive 3D Keepsake</Badge>
          <h1 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
            Personalized Snow Globe
          </h1>
          <p className="text-sm text-[#5C3E47]">
            Drag to rotate your miniature Christmas village, shake to swirl the snowfall,
            and personalize your brass plaque greeting.
          </p>
        </div>

        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Atmospheric Keepsake Stage */}
          <div className="lg:col-span-7 relative flex flex-col items-center gap-4 rounded-3xl border border-[#D4B16A]/50 bg-gradient-to-b from-[#2b0d17] via-[#4a1627] to-[#651D32] p-6 sm:p-8 shadow-[0_24px_56px_-16px_rgba(43,13,23,0.5)] overflow-hidden">
            <AtmosphericBackdrop variant="twilight" particleCount={12} />

            <div className="relative z-10 w-full flex flex-col items-center gap-3">
              <WebGLBoundary fallback={fallbackGlobe}>
                <Suspense fallback={fallbackGlobe}>
                  <SnowGlobeScene3D
                    snowActive={snowBurst}
                    shakeCount={shakeCount}
                    reducedMotion={reducedMotion}
                  />
                </Suspense>
              </WebGLBoundary>

              <motion.div
                key={greeting}
                initial={{ opacity: 0.75, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-xs rounded-2xl border-2 border-[#D4B16A]/75 bg-gradient-to-b from-[#651D32] to-[#3f111f] px-5 py-3 text-center shadow-lg"
              >
                <p className="font-serif text-base font-semibold text-[#D4B16A] truncate">
                  {greeting || 'Every Gift Has a Story'}
                </p>
                <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-[#F3DDE1]/75">
                  GIFTORA · 2026
                </p>
              </motion.div>

              <p className="inline-flex items-center gap-1.5 text-xs text-[#F3DDE1]/85">
                <RotateCw className="h-3.5 w-3.5 text-[#D4B16A]" aria-hidden="true" />
                Drag or touch the globe to rotate · Scroll/pinch to zoom
              </p>
            </div>
          </div>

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
              <motion.div whileTap={{ scale: 0.96 }}>
                <Button size="lg" fullWidth onClick={handleShake}>
                  <Snowflake className="h-4 w-4" aria-hidden="true" />
                  Shake Snow Globe
                </Button>
              </motion.div>
              <Button variant="outline" onClick={() => setSnowBurst((v) => !v)}>
                {snowBurst ? 'Pause Snowfall' : 'Resume Snowfall'}
              </Button>
            </div>
          </Card>
        </div>
      </SceneTransition>
    </AppLayout>
  );
};
