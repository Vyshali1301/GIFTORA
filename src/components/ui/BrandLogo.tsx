import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

interface BrandLogoProps {
  showTagline?: boolean;
  to?: string;
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  showTagline = false,
  to = '/',
  compact = false,
}) => {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-3 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A51F38] rounded-lg"
    >
      <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#A51F38] to-[#651D32] text-[#FFF8F0] shadow-sm ring-1 ring-[#D4B16A]/50 transition-transform duration-300 group-hover:scale-105">
        <Sparkles className="h-5 w-5 text-[#D4B16A]" aria-hidden="true" />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-serif font-bold tracking-[0.14em] text-[#651D32] ${
            compact ? 'text-lg' : 'text-xl sm:text-2xl'
          }`}
        >
          GIFTORA
        </span>
        {showTagline && (
          <span className="mt-0.5 text-[11px] font-medium tracking-wide text-[#6E4F58]">
            Every Gift Has a Story.
          </span>
        )}
      </span>
    </Link>
  );
};
