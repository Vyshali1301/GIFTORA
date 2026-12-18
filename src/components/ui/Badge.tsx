import React from 'react';

type BadgeTone = 'cherry' | 'burgundy' | 'gold' | 'pine' | 'blush';

interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  cherry: 'bg-[#A51F38]/10 text-[#A51F38] border-[#A51F38]/25',
  burgundy: 'bg-[#651D32]/10 text-[#651D32] border-[#651D32]/25',
  gold: 'bg-[#D4B16A]/20 text-[#651D32] border-[#D4B16A]/50',
  pine: 'bg-[#82977B]/18 text-[#3f5239] border-[#82977B]/40',
  blush: 'bg-[#F3DDE1] text-[#651D32] border-[#D99AA8]/50',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  tone = 'blush',
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium tracking-wide ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
};
