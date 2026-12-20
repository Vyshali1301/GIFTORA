import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';

interface InteractiveSpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
}

/**
 * Tactile keepsake card with pointer-tracking champagne-gold sheen
 * and subtle spring elevation — ideal for interactive Christmas objects.
 */
export const InteractiveSpotlightCard: React.FC<InteractiveSpotlightCardProps> = ({
  children,
  className = '',
  spotlightColor = 'rgba(212, 177, 106, 0.20)',
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setCoords({ x, y, active: true });
  };

  return (
    <motion.div
      ref={cardRef}
      whileHover={{ y: -3 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      onPointerMove={handleMove}
      onPointerLeave={() => setCoords((prev) => ({ ...prev, active: false }))}
      className={`relative overflow-hidden rounded-2xl border border-[#D99AA8]/40 bg-white/90 shadow-[0_12px_32px_-12px_rgba(101,29,50,0.10)] transition-colors hover:border-[#D4B16A]/75 hover:shadow-[0_18px_40px_-14px_rgba(101,29,50,0.18)] ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: coords.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${coords.x}% ${coords.y}%, ${spotlightColor}, transparent 70%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
};
