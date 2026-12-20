import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarHeart,
  Gift,
  Heart,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { PublicLayout } from '../components/layouts/PublicLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { AtmosphericBackdrop } from '../components/motion/AtmosphericBackdrop';
import { InteractiveSpotlightCard } from '../components/motion/InteractiveSpotlightCard';
import { SceneTransition } from '../components/motion/SceneTransition';

const STEPS = [
  {
    number: '01',
    title: 'Create an Event',
    description:
      'Set your exchange date, budget range, delivery mode, and any helpful house rules.',
    icon: CalendarHeart,
  },
  {
    number: '02',
    title: 'Invite Friends & Family',
    description:
      'Share your circle’s invite code so everyone can gather in one warm, private space.',
    icon: Users,
  },
  {
    number: '03',
    title: 'Set Gift Preferences & Wishlist',
    description:
      'Each guest shares favorite colors, hobbies, dislikes, and a personal wishlist.',
    icon: Heart,
  },
  {
    number: '04',
    title: 'Secret Santa Matching',
    description:
      'Constraint-aware matching guarantees one-to-one pairings with zero self-matches and respects all exclusion rules.',
    icon: Sparkles,
  },
  {
    number: '05',
    title: 'Discover Your Recipient',
    description:
      'Open the animated 3D gift box on the Reveal screen to discover your assigned recipient’s clues and wishes.',
    icon: Gift,
  },
  {
    number: '06',
    title: 'Choose a Meaningful Gift',
    description:
      'Use Gift Detective’s rule-based scoring to match hobbies, dislikes, and budget to curated gift ideas.',
    icon: Search,
  },
];

export const HowItWorksPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <PublicLayout>
      <section className="relative overflow-hidden bg-gradient-to-b from-[#2b0d17] via-[#4a1627] to-[#651D32] px-4 py-16 text-center text-[#FFF8F0]">
        <AtmosphericBackdrop variant="twilight" particleCount={16} />
        <div className="relative z-10 mx-auto max-w-2xl space-y-3">
          <Badge tone="gold" className="!bg-[#D4B16A]/25 !text-[#FFF8F0] !border-[#D4B16A]/65">
            The GIFTORA Journey
          </Badge>
          <h1 className="font-serif text-4xl font-bold sm:text-5xl">
            How GIFTORA Works
          </h1>
          <p className="text-sm leading-relaxed text-[#F3DDE1]/88 sm:text-base">
            Designed to make Secret Santa effortless, personal, and full of holiday anticipation.
          </p>
        </div>
      </section>

      <SceneTransition className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 space-y-12">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s) => {
            const Icon = s.icon;
            return (
              <InteractiveSpotlightCard key={s.number} className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-serif text-2xl font-bold text-[#D4B16A]">
                    {s.number}
                  </span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3DDE1] text-[#A51F38]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
                <h2 className="font-serif text-xl font-bold text-[#651D32]">{s.title}</h2>
                <p className="text-sm leading-relaxed text-[#5C3E47]">{s.description}</p>
              </InteractiveSpotlightCard>
            );
          })}
        </div>

        <div className="text-center pt-4">
          <Button size="lg" onClick={() => navigate('/dashboard')}>
            Enter Santa’s Kingdom
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </SceneTransition>
    </PublicLayout>
  );
};

export const AboutPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <PublicLayout>
      <section className="relative overflow-hidden bg-gradient-to-b from-[#2b0d17] via-[#4a1627] to-[#651D32] px-4 py-16 text-center text-[#FFF8F0]">
        <AtmosphericBackdrop variant="kingdom" particleCount={16} />
        <div className="relative z-10 mx-auto max-w-3xl space-y-3">
          <Badge tone="gold" className="!bg-[#D4B16A]/25 !text-[#FFF8F0] !border-[#D4B16A]/65">
            Our Story
          </Badge>
          <h1 className="font-serif text-4xl font-bold sm:text-5xl">
            Every Gift Has a Story.
          </h1>
          <p className="text-sm leading-relaxed text-[#F3DDE1]/90 sm:text-base">
            GIFTORA brings warmth, craft, and storytelling back to holiday gift exchanges —
            replacing rushed spreadsheets with an editorial Christmas sanctuary.
          </p>
        </div>
      </section>

      <SceneTransition className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 space-y-10">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <InteractiveSpotlightCard className="p-6 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A51F38]">
              Cinematic Experience
            </p>
            <h2 className="font-serif text-xl font-bold text-[#651D32]">
              Scroll &amp; 3D Magic
            </h2>
            <p className="text-xs leading-relaxed text-[#5C3E47]">
              A 5-scene scroll-driven gift journey, interactive 3D snow globe, and grand
              3D gift reveal crafted in Cherry Red &amp; Champagne Gold.
            </p>
          </InteractiveSpotlightCard>

          <InteractiveSpotlightCard className="p-6 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D4B16A]">
              Smart Matching
            </p>
            <h2 className="font-serif text-xl font-bold text-[#651D32]">
              Rule-Aware Pairings
            </h2>
            <p className="text-xs leading-relaxed text-[#5C3E47]">
              Constraint-checked one-to-one Secret Santa matching supporting directed and
              mutual exclusions with zero self-matches.
            </p>
          </InteractiveSpotlightCard>

          <InteractiveSpotlightCard className="p-6 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#3f5239]">
              Thoughtful Gifting
            </p>
            <h2 className="font-serif text-xl font-bold text-[#651D32]">
              Gift Detective &amp; Rituals
            </h2>
            <p className="text-xs leading-relaxed text-[#5C3E47]">
              Transparent rule-based gift scoring, wishlists, daily Advent windows, and
              the Secret Christmas Constellation.
            </p>
          </InteractiveSpotlightCard>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <Button onClick={() => navigate('/events/create')}>Create Event</Button>
          <Button variant="outline" onClick={() => navigate('/gift-detective')}>
            Explore Gift Detective
          </Button>
        </div>
      </SceneTransition>
    </PublicLayout>
  );
};

export const NotFoundPage: React.FC = () => {
  return (
    <PublicLayout>
      <div className="relative overflow-hidden bg-gradient-to-b from-[#2b0d17] via-[#4a1627] to-[#651D32] px-4 py-28 text-center text-[#FFF8F0]">
        <AtmosphericBackdrop variant="twilight" particleCount={14} />
        <div className="relative z-10 mx-auto max-w-lg space-y-5">
          <p className="font-serif text-7xl font-bold text-[#D4B16A]">404</p>
          <h1 className="font-serif text-3xl font-bold sm:text-4xl">
            This Snowy Path Leads Nowhere
          </h1>
          <p className="text-sm text-[#F3DDE1]/85">
            The page you’re looking for isn’t in the GIFTORA village. Let’s guide you back
            to the hearth.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link to="/">
              <Button variant="gold">Return Home</Button>
            </Link>
            <Link to="/dashboard">
              <Button
                variant="outline"
                className="border-[#F3DDE1]/45 bg-white/10 text-[#FFF8F0] hover:bg-white/20"
              >
                Open Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
};
