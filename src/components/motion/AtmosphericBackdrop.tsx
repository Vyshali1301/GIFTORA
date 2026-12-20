import React from 'react';

interface AtmosphericBackdropProps {
  variant?: 'kingdom' | 'twilight';
  particleCount?: number;
  className?: string;
}

/**
 * GPU-light CSS ambient winter glow & gentle falling snow dust.
 * Zero WebGL overhead — automatically stops animating under prefers-reduced-motion.
 */
export const AtmosphericBackdrop: React.FC<AtmosphericBackdropProps> = ({
  variant = 'kingdom',
  particleCount = 16,
  className = '',
}) => {
  const particles = Array.from({ length: particleCount }, (_, i) => ({
    id: i,
    left: `${4 + ((i * 23) % 92)}%`,
    delay: `${(i % 7) * 0.55}s`,
    duration: `${5.2 + (i % 4) * 1.4}s`,
    size: i % 3 === 0 ? 'h-1.5 w-1.5' : 'h-1 w-1',
    tint: i % 4 === 0 ? 'bg-[#D4B16A]/65' : 'bg-[#FFF8F0]/55',
  }));

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {variant === 'kingdom' ? (
        <>
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#D4B16A]/20 blur-3xl" />
          <div className="absolute -left-16 bottom-0 h-56 w-56 rounded-full bg-[#A51F38]/30 blur-3xl" />
        </>
      ) : (
        <>
          <div className="absolute right-0 top-0 h-52 w-52 rounded-full bg-[#D99AA8]/15 blur-3xl" />
          <div className="absolute left-0 bottom-0 h-48 w-48 rounded-full bg-[#D4B16A]/15 blur-3xl" />
        </>
      )}

      {particles.map((p) => (
        <span
          key={p.id}
          style={
            {
              left: p.left,
              '--snow-delay': p.delay,
              '--snow-duration': p.duration,
            } as React.CSSProperties
          }
          className={`animate-snow-particle absolute -top-2 rounded-full ${p.size} ${p.tint}`}
        />
      ))}
    </div>
  );
};
