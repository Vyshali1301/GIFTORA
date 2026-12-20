import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  CalendarHeart,
  Gift,
  HeartHandshake,
  Search,
  Snowflake,
  Sparkles,
  Star,
  UserPlus,
  Users,
} from 'lucide-react';
import { PublicLayout } from '../components/layouts/PublicLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { WebGLBoundary, usePrefersReducedMotion } from '../components/three/WebGLBoundary';

const CinematicGiftExperience = lazy(
  () => import('../components/three/CinematicGiftExperience')
);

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
      'Experience a cinematic 3D gift-opening reveal tied to your matched Secret Santa recipient.',
    icon: Sparkles,
  },
  {
    step: '04',
    title: 'Celebrate Together',
    description:
      'Count down the days with the Advent Calendar, 3D Snow Globe, and Secret Christmas Constellation.',
    icon: HeartHandshake,
  },
];

const FEATURE_HIGHLIGHTS = [
  {
    title: 'Editorial Event Studio',
    description:
      'Set minimum and maximum budgets, currency, delivery mode, and structured exclusion rules in one serene workspace.',
    icon: CalendarHeart,
  },
  {
    title: 'Personal Wishlists & Tastes',
    description:
      'Go beyond generic links—capture favorite scents, colors, dietary notes, and heartfelt likes or dislikes.',
    icon: Gift,
  },
  {
    title: 'Rule-Based Gift Detective',
    description:
      'Transparent gift scoring tailored to hobbies, dislikes, favorite categories, and budget tiers.',
    icon: Search,
  },
  {
    title: 'Advent & 3D Snow Globe Rituals',
    description:
      'Keep December warm with daily Advent reflections and an interactive, personalized 3D winter snow globe.',
    icon: Snowflake,
  },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();
  const storyContainerRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef(0);
  const [activeChapter, setActiveChapter] = useState(0);

  useEffect(() => {
    const updateScrollProgress = () => {
      const container = storyContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const scrollable = Math.max(1, container.offsetHeight - window.innerHeight);
      const raw = (-rect.top) / scrollable;
      const clamped = Math.max(0, Math.min(1, raw));
      scrollProgressRef.current = clamped;

      const chapter = Math.min(4, Math.floor(clamped * 5));
      setActiveChapter((prev) => (prev === chapter ? prev : chapter));
    };

    updateScrollProgress();
    window.addEventListener('scroll', updateScrollProgress, { passive: true });
    window.addEventListener('resize', updateScrollProgress, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScrollProgress);
      window.removeEventListener('resize', updateScrollProgress);
    };
  }, []);

  const jumpToChapter = (chapterIndex: number) => {
    const container = storyContainerRef.current;
    if (!container) return;
    const top = container.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(0, container.offsetHeight - window.innerHeight);
    window.scrollTo({
      top: top + (chapterIndex / 4) * scrollable,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  const cinematicFallback = (
    <div className="relative flex h-full w-full items-center justify-center bg-gradient-to-b from-[#240a13] via-[#4a1627] to-[#651D32]">
      <div className="flex flex-col items-center text-center text-[#FFF8F0]/80 px-6">
        <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-[#D4B16A]/60 bg-[#A51F38]/80 shadow-[0_0_40px_rgba(212,177,106,0.35)]">
          <Gift className="h-11 w-11 text-[#D4B16A]" aria-hidden="true" />
        </div>
        <p className="mt-4 font-serif text-lg tracking-wide text-[#D4B16A]">
          GIFTORA Winter Sanctuary
        </p>
      </div>
    </div>
  );

  return (
    <PublicLayout>
      {/* 5-Scene Scroll-Driven Cinematic 3D Story */}
      <div ref={storyContainerRef} className="relative bg-[#240a13]">
        {/* Sticky Full-Viewport 3D Stage */}
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          <WebGLBoundary fallback={cinematicFallback}>
            <Suspense fallback={cinematicFallback}>
              <CinematicGiftExperience
                scrollProgressRef={scrollProgressRef}
                reducedMotion={reducedMotion}
              />
            </Suspense>
          </WebGLBoundary>

          {/* Subtle chapter indicator dots on desktop */}
          <nav
            aria-label="Story Scenes"
            className="hidden md:flex fixed right-4 lg:right-6 top-1/2 -translate-y-1/2 z-40 flex-col items-end gap-3 pointer-events-none"
          >
            {[
              'Enter',
              'The Gift',
              'Transformation',
              'Universe',
              'Invitation',
            ].map((label, idx) => (
              <button
                key={label}
                type="button"
                aria-label={`Jump to Scene ${idx + 1}: ${label}`}
                onClick={() => jumpToChapter(idx)}
                className={`group pointer-events-auto relative flex items-center justify-end gap-2 p-1 cursor-pointer focus:outline-none ${
                  activeChapter === idx ? 'opacity-100' : 'opacity-65 hover:opacity-100'
                }`}
              >
                <span className="pointer-events-none hidden lg:inline absolute right-6 whitespace-nowrap rounded-full bg-[#240a13]/85 px-2.5 py-0.5 text-[11px] font-medium text-[#FFF8F0] opacity-0 transition-opacity group-hover:opacity-100">
                  {label}
                </span>
                <span
                  className={`block rounded-full transition-all ${
                    activeChapter === idx
                      ? 'h-3 w-3 bg-[#D4B16A] shadow-[0_0_12px_rgba(212,177,106,0.9)]'
                      : 'h-2 w-2 bg-[#FFF8F0]/70'
                  }`}
                />
              </button>
            ))}
          </nav>

          {/* Dark editorial vignette for crisp foreground legibility */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#240a13]/70 via-transparent to-[#240a13]/45"
          />
        </div>

        {/* Scrollable Story Chapters (pointer-events-none on wrappers so 3D drag/hover works) */}
        <div className="relative z-10 -mt-[100vh] pointer-events-none">
          {/* SCENE 1 — Enter the Christmas Dimension */}
          <section className="min-h-screen flex items-center px-4 sm:px-6 lg:px-10 py-20">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65 }}
              className="mx-auto max-w-7xl w-full"
            >
              <div className="pointer-events-auto max-w-2xl rounded-3xl border border-[#D4B16A]/35 bg-[#240a13]/68 p-7 sm:p-10 text-[#FFF8F0] backdrop-blur-md shadow-[0_24px_60px_rgba(0,0,0,0.45)] space-y-5">
                <Badge
                  tone="gold"
                  className="!bg-[#D4B16A]/25 !text-[#FFF8F0] !border-[#D4B16A]/65"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Every Gift Has a Story
                </Badge>
                <h1 className="font-serif text-4xl font-bold leading-[1.06] sm:text-5xl lg:text-6xl">
                  Enter the{' '}
                  <span className="italic text-[#D4B16A]">Magical</span>{' '}
                  Christmas Dimension
                </h1>
                <p className="text-sm leading-relaxed text-[#F3DDE1]/90 sm:text-base max-w-xl">
                  GIFTORA transforms holiday Secret Santa into a candlelit winter story.
                  Snow falls softly over a glowing village while Santa glides overhead—scroll
                  down to awaken the central gift.
                </p>
                <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                  <Button size="lg" onClick={() => navigate('/events/create')}>
                    Create Your Christmas Event
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    className="border-[#F3DDE1]/45 bg-white/10 text-[#FFF8F0] hover:bg-white/20"
                    onClick={() => navigate('/how-it-works')}
                  >
                    Explore How It Works
                  </Button>
                </div>
                <p className="inline-flex items-center gap-2 pt-2 text-xs font-medium text-[#D4B16A]">
                  <ArrowDown className="h-3.5 w-3.5 animate-bounce" aria-hidden="true" />
                  Scroll to begin the story · Drag or click the 3D gift anytime
                </p>
              </div>
            </motion.div>
          </section>

          {/* SCENE 2 — The Magical Gift */}
          <section className="min-h-screen flex items-end md:items-center px-4 sm:px-6 lg:px-10 py-20">
            <div className="mx-auto max-w-7xl w-full flex justify-end">
              <div className="pointer-events-auto max-w-md rounded-3xl border border-[#D4B16A]/35 bg-[#240a13]/72 p-6 sm:p-8 text-[#FFF8F0] backdrop-blur-md space-y-3 shadow-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4B16A]">
                  Chapter II · The Magical Gift
                </p>
                <h2 className="font-serif text-3xl font-bold sm:text-4xl">
                  Crafted in Crimson &amp; Champagne Gold
                </h2>
                <p className="text-sm leading-relaxed text-[#F3DDE1]/88">
                  Every circle begins with a single sealed gift. Hover to awaken its warm
                  hearth glow, click for a playful chime bounce, or drag horizontally to
                  admire the satin ribbon from every angle.
                </p>
              </div>
            </div>
          </section>

          {/* SCENE 3 — The Gift Transformation */}
          <section className="min-h-screen flex items-end md:items-center px-4 sm:px-6 lg:px-10 py-20">
            <div className="mx-auto max-w-7xl w-full">
              <div className="pointer-events-auto max-w-md rounded-3xl border border-[#D4B16A]/35 bg-[#240a13]/72 p-6 sm:p-8 text-[#FFF8F0] backdrop-blur-md space-y-3 shadow-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4B16A]">
                  Chapter III · The Transformation
                </p>
                <h2 className="font-serif text-3xl font-bold sm:text-4xl">
                  Unribbon the Wonder Inside
                </h2>
                <p className="text-sm leading-relaxed text-[#F3DDE1]/88">
                  As you scroll, the champagne-gold ribbons separate, the sculpted lid
                  rises, and radiant particles burst upward—reversing smoothly whenever you
                  scroll back.
                </p>
              </div>
            </div>
          </section>

          {/* SCENE 4 — The Secret Santa Universe */}
          <section className="min-h-screen flex items-end md:items-center px-4 sm:px-6 lg:px-10 py-20">
            <div className="mx-auto max-w-7xl w-full flex justify-end">
              <div className="pointer-events-auto max-w-md rounded-3xl border border-[#D4B16A]/35 bg-[#240a13]/72 p-6 sm:p-8 text-[#FFF8F0] backdrop-blur-md space-y-3 shadow-2xl">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#D4B16A]">
                  <Star className="h-3.5 w-3.5" aria-hidden="true" />
                  Chapter IV · Secret Santa Universe
                </div>
                <h2 className="font-serif text-3xl font-bold sm:text-4xl">
                  Connected Beneath the Stars
                </h2>
                <p className="text-sm leading-relaxed text-[#F3DDE1]/88">
                  Sparks from the gift become a glowing constellation—celebrating friends
                  and family secretly linked through thoughtful giving. Actual assignments
                  are never revealed in public constellation views.
                </p>
              </div>
            </div>
          </section>

          {/* SCENE 5 — The Christmas Invitation */}
          <section className="min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-10 py-20">
            <div className="pointer-events-auto max-w-2xl w-full rounded-3xl border border-[#D4B16A]/55 bg-[#240a13]/78 p-8 sm:p-11 text-center text-[#FFF8F0] backdrop-blur-md space-y-6 shadow-[0_24px_64px_rgba(0,0,0,0.5)]">
              <Badge
                tone="gold"
                className="!bg-[#D4B16A]/25 !text-[#FFF8F0] !border-[#D4B16A]/65"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Chapter V · The Christmas Invitation
              </Badge>
              <h2 className="font-serif text-3xl font-bold sm:text-5xl">
                Begin Your Holiday Story
              </h2>
              <p className="mx-auto max-w-lg text-sm leading-relaxed text-[#F3DDE1]/90 sm:text-base">
                Gather your circle, set thoughtful exclusions, run constraint-checked
                Secret Santa matching, and open the cinematic 3D gift reveal.
              </p>
              <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row sm:flex-wrap">
                <Button size="lg" onClick={() => navigate('/events/create')}>
                  Create an Event
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  variant="gold"
                  size="lg"
                  onClick={() => navigate('/events/join')}
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  Join an Event
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="border-[#F3DDE1]/45 bg-white/10 text-[#FFF8F0] hover:bg-white/20"
                  onClick={() => navigate('/dashboard')}
                >
                  Explore GIFTORA
                </Button>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Editorial Overview Below the Cinematic Journey */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 bg-[#FFF8F0]">
        <div className="mx-auto max-w-2xl text-center space-y-3">
          <Badge tone="blush">The Ritual</Badge>
          <h2 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
            How Secret Santa Works in GIFTORA
          </h2>
          <p className="text-sm leading-relaxed text-[#5C3E47] sm:text-base">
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
                  <p className="mt-2 text-sm leading-relaxed text-[#5C3E47]">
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
              Enter Your Village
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
                    <p className="mt-2 text-sm leading-relaxed text-[#5C3E47]">
                      {feat.description}
                    </p>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quick Feature Links */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <Card hoverable className="p-7 flex flex-col justify-between">
            <div className="space-y-2.5">
              <Badge tone="cherry">Daily Ritual</Badge>
              <h3 className="font-serif text-2xl font-bold text-[#651D32]">
                Advent Calendar
              </h3>
              <p className="text-sm text-[#5C3E47]">
                Unseal daily December reflections and cozy gifting prompts.
              </p>
            </div>
            <div className="pt-5">
              <Button variant="secondary" size="sm" onClick={() => navigate('/advent-calendar')}>
                Open Calendar <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </Card>

          <Card hoverable className="p-7 flex flex-col justify-between">
            <div className="space-y-2.5">
              <Badge tone="gold">3D Keepsake</Badge>
              <h3 className="font-serif text-2xl font-bold text-[#651D32]">
                Interactive Snow Globe
              </h3>
              <p className="text-sm text-[#5C3E47]">
                Rotate, shake, and personalize your bespoke winter village globe.
              </p>
            </div>
            <div className="pt-5">
              <Button variant="outline" size="sm" onClick={() => navigate('/snow-globe')}>
                Visit Snow Globe <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </Card>

          <Card hoverable className="p-7 flex flex-col justify-between">
            <div className="space-y-2.5">
              <Badge tone="pine">Gift Ideas</Badge>
              <h3 className="font-serif text-2xl font-bold text-[#651D32]">
                Rule-Based Gift Detective
              </h3>
              <p className="text-sm text-[#5C3E47]">
                Transparent gift scoring based on hobbies, dislikes, and budget.
              </p>
            </div>
            <div className="pt-5">
              <Button variant="outline" size="sm" onClick={() => navigate('/gift-detective')}>
                Explore Ideas <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </Card>
        </div>
      </section>
    </PublicLayout>
  );
};
