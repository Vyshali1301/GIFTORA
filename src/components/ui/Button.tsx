import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'gold';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#A51F38] text-[#FFF8F0] hover:bg-[#651D32] shadow-[0_10px_24px_-8px_rgba(165,31,56,0.35)] border border-[#A51F38]',
  secondary:
    'bg-[#F3DDE1] text-[#651D32] hover:bg-[#D99AA8]/45 border border-[#D99AA8]/60',
  outline:
    'bg-[#FFF8F0] text-[#651D32] hover:bg-[#F3DDE1]/60 border border-[#651D32]/25 hover:border-[#651D32]/50',
  ghost:
    'bg-transparent text-[#651D32] hover:bg-[#F3DDE1]/50 border border-transparent',
  gold:
    'bg-[#D4B16A] text-[#2D141C] hover:bg-[#c5a055] border border-[#D4B16A] shadow-sm font-semibold',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-2 text-xs rounded-lg',
  md: 'px-5 py-2.5 text-sm rounded-xl',
  lg: 'px-7 py-3.5 text-base rounded-xl',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  children,
  type = 'button',
  ...props
}) => {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
