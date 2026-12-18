import React from 'react';
import { Info } from 'lucide-react';

interface DemoBannerProps {
  title?: string;
  message: string;
  className?: string;
}

export const DemoBanner: React.FC<DemoBannerProps> = ({
  title = 'Phase 1 Interactive Demo',
  message,
  className = '',
}) => {
  return (
    <div
      role="status"
      className={`flex items-start gap-3 rounded-xl border border-[#D4B16A]/50 bg-[#F3DDE1]/45 px-4 py-3 text-sm text-[#651D32] ${className}`}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#A51F38]" aria-hidden="true" />
      <div>
        <span className="font-semibold">{title}: </span>
        <span className="text-[#2D141C]/90">{message}</span>
      </div>
    </div>
  );
};
