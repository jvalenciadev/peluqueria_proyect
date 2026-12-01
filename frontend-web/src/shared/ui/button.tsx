'use client';

import * as React from 'react';
import { cn } from '@/shared/utils/cn';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'forest';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#161412] text-[#F5F0E8] hover:bg-[#2A2622] border border-[#161412]',
  secondary:
    'bg-[#B08752] text-[#FFFFFF] hover:bg-[#96703F] border border-[#B08752]',
  forest:
    'bg-[#294D3E] text-[#FFFFFF] hover:bg-[#1F3B2F] border border-[#294D3E]',
  outline:
    'bg-[#FFFFFF] text-[#161412] border border-[#DDD5C7] hover:bg-[#EFEAE0]',
  ghost:
    'bg-transparent text-[#686056] hover:bg-[#EFEAE0] hover:text-[#161412]',
  danger:
    'bg-[#9B362E] text-[#FFFFFF] hover:bg-[#7F2A24] border border-[#9B362E]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3.5 text-xs font-medium',
  md: 'h-10 px-4 text-sm font-medium',
  lg: 'h-12 px-6 text-sm font-medium tracking-wide',
  icon: 'h-9 w-9 p-0',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled,
      children,
      ...props
    },
    ref,
  ) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md transition-all duration-150 cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08752]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F4EE]',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    >
      {loading ? (
        <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : null}
      {children}
    </button>
  ),
);
Button.displayName = 'Button';
