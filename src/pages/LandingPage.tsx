import React, { Suspense, lazy } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarHeart,
  Gift,
  HeartHandshake,
  Search,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Users,
} from 'lucide-react';
import { PublicLayout } from '../components/layouts/PublicLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { WebGLBoundary, usePrefersReducedMotion } from '../components/three/WebGLBoundary';

const ChristmasVillage3D = lazy(() => import('../components/three/ChristmasVillage3D'));

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Gather Your Circle',
    description:
      'Create a private Christmas exchange with budget bounds, exchange dates, and thoughtful house rules.',
    icon: Users,
  },
  {
    step: '02',
    title: 'Share Gift Clues',
    description:
      'Each participant curates their favorite colors, hobbies, cozy rituals, and personal wishlist.',
    icon: Gift,
  },
  {
    step: '03',
    title: 'Unseal the Reveal',
    description:
      'Experience a suspenseful Secret Santa reveal with a clear view of your recipient’s wishes.',
    icon: Sparkles,
  },
  {
    step: '04',
    title: 'Celebrate Together',
    description:
      'Count down the days with the Advent Calendar, Snow Globe, and curated gift inspiration.',
    icon: HeartHandshake,
  },
];

const FEATURE_HIGHLIGHTS = [
  {
    title: 'Editorial Event Studio',
    description:
      'Set minimum and maximum budgets, currency, delivery mode, and exclusion preferences in one serene workspace.',
    icon: CalendarHeart,
  },
  {
    title: 'Personal Wishlists & Tastes',
    description:
      'Go beyond generic links—capture favorite scents, colors, dietary notes, and heartfelt likes or dislikes.',
    icon: Gift,
  },
  {
    title: 'AI Gift Detective (Preview)',
    description:
      'Structured gift discovery designed around recipient interests and budget tiers, ready for Phase 3 intelligence.',
    icon: Search,
  },
  {
    title: 'Advent & Snow Globe Rituals',
    description:
      'Keep December warm with daily Advent reflections and an interactive, personalized winter snow globe.',
    icon: Snowflake,
  },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();

  const villageFallback = (
    <div className="relative mx-auto max-w-md rounded-3xl border border-[#D4B16A]/50 bg-[#651D32] p-7 text-[#FFF8F0] shadow-[0_24px_54px_-16px_rgba(101,29,50,0.42)]">
      <div className="flex items-center justify-between border-b border-[#F3DDE1]/15 pb-4">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4B16A]">
          Winter Hearth 2026
        </span>
        <span className="rounded-full bg-[#82977B]/25 px-2.5 py-0.5 text-[11px] font-medium text-[#F3DDE1]">
          Storybook Preview
        </span>
      </div>

      <div className="my-7 flex flex-col items-center text-center">
        <div className="relative flex h-28 w-28 items-center justify-center rounded-2xl border border-[#D4B16A]/60 bg-gradient-to-br from-[#A51F38] to-[#4f1526] shadow-[0_0_32px_-4px_rgba(212,177,106,0.4)]">
          <Gift className="h-12 w-12 text-[#D4B16A]" aria-hidden="true" />
          <span className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#D4B16A] text-[#2D141C] shadow">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>

        <h2 className="mt-5 font-serif text-2xl font-semibold text-[#FFF8F0]">
          Sealed With Warmth
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#F3DDE1]/85">
          “Linen journals, cedarwood candles, and a handwritten clue tucked beneath
          crimson ribbon.”
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2.5 rounded-2xl border border-[#F3DDE1]/15 bg-[#4e1526]/70 p-3.5 text-center">
        <div>
          <p className="text-[11px] text-[#F3DDE1]/70">Budget</p>
          <p className="mt-0.5 text-sm font-semibold text-[#D4B16A]">$25–$50</p>
        </div>
        <div className="border-x border-[#F3DDE1]/15">
          <p className="text-[11px] text-[#F3DDE1]/70">Exchange</p>
          <p className="mt-0.5 text-sm font-semibold text-[#FFF8F0]">Dec 24</p>
        </div>
        <div>
          <p className="text-[11px] text-[#F3DDE1]/70">Circle</p>
          <p className="mt-0.5 text-sm font-semibold text-[#FFF8F0]">12 Guests</p>
        </div>
      </div>
    </div>
  );

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#D99AA8]/30 bg-gradient-to-b from-[#FFF8F0] via-[#FFF8F0] to-[#F3DDE1]/45">
        {/* Subtle ambient winter glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-[#D4B16A]/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-80 w-80 rounded-full bg-[#D99AA8]/20 blur-3xl"
        />

        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-6 space-y-6"
          >
            <Badge tone="gold">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Every Gift Has a Story
            </Badge>

            <h1 className="font-serif text-4xl font-bold leading-[1.08] text-[#651D32] sm:text-5xl lg:text-6xl">
              Step Into a{' '}
              <span className="italic text-[#A51F38]">Magical</span>{' '}
              Christmas Secret Santa Village
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#6E4F58] sm:text-lg">
              GIFTORA transforms holiday gifting into an unhurried, candlelit ritual.
              Organize Secret Santa gatherings, curate personal wishlists, and discover
              thoughtful gifts that feel genuinely unforgettable.
            </p>

            <div className="flex flex-col gap-3.5 pt-2 sm:flex-row sm:items-center">
              <Button size="lg" onClick={() => navigate('/events/create')}>
                Create Your Christmas Event
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => navigate('/how-it-works')}
              >
                Explore How It Works
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-4 text-xs font-medium text-[#6E4F58]">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#82977B]" aria-hidden="true" />
                Private &amp; Invitation-Only Circles
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#D4B16A]" aria-hidden="true" />
                Interactive Phase 1 Frontend Demo
              </span>
            </div>
          </motion.div>

          {/* Interactive 3D Christmas Village & Santa Sleigh */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="relative h-[380px] sm:h-[440px] w-full rounded-3xl border-2 border-[#D4B16A]/55 bg-[#2b0d17] shadow-[0_28px_64px_-16px_rgba(101,29,50,0.48)] overflow-hidden">
              <WebGLBoundary fallback={villageFallback}>
                <Suspense fallback={villageFallback}>
                  <ChristmasVillage3D reducedMotion={reducedMotion} />
                </Suspense>
              </WebGLBoundary>
              <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4B16A]/50 bg-[#2b0d17]/75 px-3 py-1 text-xs font-medium text-[#FFF8F0] backdrop-blur-xs">
                  <Sparkles className="h-3.5 w-3.5 text-[#D4B16A]" aria-hidden="true" />
                  GIFTORA 3D Village &amp; Santa’s Sleigh
                </span>
                <span className="hidden sm:inline-block rounded-full border border-[#F3DDE1]/25 bg-[#2b0d17]/70 px-2.5 py-1 text-[11px] font-medium text-[#F3DDE1]/85 backdrop-blur-xs">
                  Drag to orbit
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* How Secret Santa Works */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center space-y-3">
          <Badge tone="blush">The Ritual</Badge>
          <h2 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
            How Secret Santa Works in GIFTORA
          </h2>
          <p className="text-sm leading-relaxed text-[#6E4F58] sm:text-base">
            From your first invitation to the final unwrapping, every step is designed
            with clarity, warmth, and holiday anticipation.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step} hoverable className="p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-serif text-2xl font-bold text-[#D4B16A]">
                      {item.step}
                    </span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3DDE1]/70 text-[#A51F38]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="mt-5 font-serif text-xl font-semibold text-[#651D32]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#6E4F58]">
                    {item.description}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Feature Highlights */}
      <section id="features" className="border-y border-[#D99AA8]/30 bg-[#F3DDE1]/25">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl space-y-3">
              <Badge tone="pine">Crafted Features</Badge>
              <h2 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
                Designed for Thoughtful Givers
              </h2>
            </div>
            <Button variant="outline" onClick={() => navigate('/dashboard')}>
              Open Interactive Demo
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {FEATURE_HIGHLIGHTS.map((feat) => {
              const Icon = feat.icon;
              return (
                <Card key={feat.title} hoverable className="p-7 flex gap-5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#651D32] text-[#D4B16A]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-serif text-xl font-semibold text-[#651D32]">
                      {feat.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#6E4F58]">
                      {feat.description}
                    </p>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* AI Gift Detective Spotlight */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 rounded-3xl border border-[#D4B16A]/45 bg-gradient-to-br from-[#651D32] to-[#4b1324] p-8 text-[#FFF8F0] shadow-[0_24px_54px_-16px_rgba(101,29,50,0.35)] sm:p-12 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-5">
            <Badge tone="gold">
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              AI Gift Detective (Phase 1 Preview)
            </Badge>
            <h2 className="font-serif text-3xl font-bold sm:text-4xl">
              Never Guess Blindly Under the Tree Again
            </h2>
            <p className="text-sm leading-relaxed text-[#F3DDE1]/90 sm:text-base">
              GIFTORA’s AI Gift Detective pairs your recipient’s hobbies, favorite colors,
              and budget tier to surface inspired, meaningful gift ideas. In Phase 1, you
              can explore the full interactive Detective interface with curated demo
              recommendations before live AI connects in Phase 3.
            </p>
            <div className="pt-2">
              <Button variant="gold" onClick={() => navigate('/gift-detective')}>
                Try Gift Detective Preview
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <div className="rounded-2xl border border-[#F3DDE1]/20 bg-white/10 p-4 backdrop-blur-xs">
              <div className="flex items-center justify-between text-xs text-[#D4B16A]">
                <span>Demo Suggestion • $38</span>
                <span>Books &amp; Stationery</span>
              </div>
              <p className="mt-1.5 font-serif text-lg font-semibold">
                Engraved Brass Pocket Pen &amp; Linen Notebook
              </p>
              <p className="mt-1 text-xs text-[#F3DDE1]/80">
                Matched to architectural sketching &amp; minimalist brass accents.
              </p>
            </div>
            <div className="rounded-2xl border border-[#F3DDE1]/20 bg-white/10 p-4 backdrop-blur-xs">
              <div className="flex items-center justify-between text-xs text-[#D4B16A]">
                <span>Demo Suggestion • $34</span>
                <span>Specialty Coffee</span>
              </div>
              <p className="mt-1.5 font-serif text-lg font-semibold">
                Small-Batch Winter Roast &amp; Ceramic Tasting Cup
              </p>
              <p className="mt-1 text-xs text-[#F3DDE1]/80">
                Matched to pour-over coffee rituals &amp; warm morning routines.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Magical Christmas Experience */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card hoverable className="p-8 flex flex-col justify-between bg-gradient-to-br from-white to-[#F3DDE1]/35">
            <div className="space-y-3">
              <Badge tone="cherry">Daily Ritual</Badge>
              <h3 className="font-serif text-2xl font-bold text-[#651D32]">
                24-Day Interactive Advent Calendar
              </h3>
              <p className="text-sm leading-relaxed text-[#6E4F58]">
                Unseal daily winter reflections, cozy gifting prompts, and festive
                activities as Christmas Eve draws near.
              </p>
            </div>
            <div className="pt-6">
              <Button variant="secondary" onClick={() => navigate('/advent-calendar')}>
                Open Advent Calendar
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </Card>

          <Card hoverable className="p-8 flex flex-col justify-between bg-gradient-to-br from-white to-[#D4B16A]/15">
            <div className="space-y-3">
              <Badge tone="gold">Winter Keepsake</Badge>
              <h3 className="font-serif text-2xl font-bold text-[#651D32]">
                Personalized Christmas Snow Globe
              </h3>
              <p className="text-sm leading-relaxed text-[#6E4F58]">
                Shake your bespoke winter village globe, customize your seasonal greeting,
                and preview our Phase 1 snow-particle keepsake.
              </p>
            </div>
            <div className="pt-6">
              <Button variant="outline" onClick={() => navigate('/snow-globe')}>
                Visit Snow Globe
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </Card>
        </div>
      </section>

      {/* Final CTA */}
      <section className="border-t border-[#D99AA8]/30 bg-[#F3DDE1]/40">
        <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 lg:px-8">
          <ShieldCheck className="mx-auto h-8 w-8 text-[#82977B]" aria-hidden="true" />
          <h2 className="mt-4 font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
            Ready to Begin Your Christmas Story?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#6E4F58] sm:text-base">
            Explore the full GIFTORA interactive frontend demo—create an event, customize
            your wishlist, and experience the Secret Santa reveal preview.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Button size="lg" onClick={() => navigate('/events/create')}>
              Create Your Christmas Event
            </Button>
            <Button variant="outline" size="lg" onClick={() => navigate('/dashboard')}>
              Enter Demo Dashboard
            </Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
