import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hoverable?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  hoverable = false,
}) => {
  return (
    <div
      className={`rounded-2xl border border-[#D99AA8]/35 bg-white/85 backdrop-blur-xs shadow-[0_10px_30px_-12px_rgba(101,29,50,0.08)] ${
        hoverable
          ? 'transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D4B16A]/70 hover:shadow-[0_16px_36px_-12px_rgba(101,29,50,0.14)]'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
};
