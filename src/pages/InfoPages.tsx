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
import { Card } from '../components/ui/Card';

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
    title: 'Secret Santa Matching (Phase 3)',
    description:
      'Automated, rule-aware Secret Santa pairing will connect participants privately in Phase 3.',
    icon: Sparkles,
  },
  {
    number: '05',
    title: 'Discover Your Recipient',
    description:
      'Break the golden wax seal in our Secret Santa Reveal to view your recipient’s clues.',
    icon: Gift,
  },
  {
    number: '06',
    title: 'Choose a Meaningful Gift',
    description:
      'Use AI Gift Detective (previewed with curated demo ideas in Phase 1) to find the perfect present.',
    icon: Search,
  },
];

export const HowItWorksPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 space-y-12">
        <div className="mx-auto max-w-2xl text-center space-y-3">
          <Badge tone="gold">The GIFTORA Journey</Badge>
          <h1 className="font-serif text-4xl font-bold text-[#651D32] sm:text-5xl">
            How GIFTORA Works
          </h1>
          <p className="text-sm leading-relaxed text-[#6E4F58] sm:text-base">
            Designed to make Secret Santa effortless, personal, and full of holiday anticipation.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s) => {
            const Icon = s.icon;
            return (
              <Card key={s.number} hoverable className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-serif text-2xl font-bold text-[#D4B16A]">
                    {s.number}
                  </span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3DDE1] text-[#A51F38]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
                <h2 className="font-serif text-xl font-bold text-[#651D32]">{s.title}</h2>
                <p className="text-sm leading-relaxed text-[#6E4F58]">{s.description}</p>
              </Card>
            );
          })}
        </div>

        <div className="text-center pt-4">
          <Button size="lg" onClick={() => navigate('/dashboard')}>
            Explore Interactive Demo
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </PublicLayout>
  );
};

export const AboutPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 space-y-10">
        <div className="space-y-4">
          <Badge tone="cherry">Our Story</Badge>
          <h1 className="font-serif text-4xl font-bold text-[#651D32] sm:text-5xl">
            Every Gift Has a Story.
          </h1>
          <p className="text-base leading-relaxed text-[#6E4F58]">
            GIFTORA was created to bring warmth, craft, and storytelling back to holiday
            gift exchanges. Instead of rushed spreadsheets or forgettable gift cards,
            GIFTORA invites friends, families, and creative teams into an editorial Christmas
            village.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <Card className="p-6 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A51F38]">
              Day 1 · Phase 1
            </p>
            <h2 className="font-serif text-xl font-bold text-[#651D32]">
              Complete Frontend
            </h2>
            <p className="text-xs leading-relaxed text-[#6E4F58]">
              Full editorial UI, design system, interactive local demo flows, Advent
              Calendar, and Snow Globe preview.
            </p>
          </Card>

          <Card className="p-6 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D4B16A]">
              Day 2 · Phase 2
            </p>
            <h2 className="font-serif text-xl font-bold text-[#651D32]">
              Magical 3D Experience
            </h2>
            <p className="text-xs leading-relaxed text-[#6E4F58]">
              Immersive 3D Christmas village and interactive 3D Snow Globe built on top of
              this frontend foundation.
            </p>
          </Card>

          <Card className="p-6 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#82977B]">
              Day 3 · Phase 3
            </p>
            <h2 className="font-serif text-xl font-bold text-[#651D32]">
              AI &amp; Live Backend
            </h2>
            <p className="text-xs leading-relaxed text-[#6E4F58]">
              Real authentication, persistent events, Secret Santa matching engine, and
              live AI Gift Detective inference.
            </p>
          </Card>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button onClick={() => navigate('/events/create')}>Create Demo Event</Button>
          <Button variant="outline" onClick={() => navigate('/gift-detective')}>
            Preview AI Gift Detective
          </Button>
        </div>
      </div>
    </PublicLayout>
  );
};

export const NotFoundPage: React.FC = () => {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-lg px-4 py-24 text-center space-y-5">
        <p className="font-serif text-6xl font-bold text-[#D4B16A]">404</p>
        <h1 className="font-serif text-3xl font-bold text-[#651D32]">
          This Snowy Path Leads Nowhere
        </h1>
        <p className="text-sm text-[#6E4F58]">
          The page you’re looking for isn’t in the GIFTORA village. Let’s guide you back
          to the hearth.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link to="/">
            <Button>Return Home</Button>
          </Link>
          <Link to="/dashboard">
            <Button variant="outline">Open Dashboard</Button>
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
};
