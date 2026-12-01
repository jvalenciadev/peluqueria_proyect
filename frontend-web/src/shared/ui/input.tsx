'use client';

import * as React from 'react';
import { cn } from '@/shared/utils/cn';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'h-10 w-full rounded-md border border-[#DDD5C7] bg-[#FFFFFF] px-3.5 text-sm text-[#161412]',
      'placeholder:text-[#686056]/55 focus:border-[#B08752] focus:outline-none focus:ring-2 focus:ring-[#B08752]/20',
      'disabled:cursor-not-allowed disabled:bg-[#EFEAE0]/60',
      className,
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'h-10 w-full rounded-md border border-[#DDD5C7] bg-[#FFFFFF] px-3 text-sm text-[#161412]',
      'focus:border-[#B08752] focus:outline-none focus:ring-2 focus:ring-[#B08752]/20',
      'disabled:cursor-not-allowed disabled:bg-[#EFEAE0]/60',
      className,
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'w-full rounded-md border border-[#DDD5C7] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#161412]',
      'placeholder:text-[#686056]/55 focus:border-[#B08752] focus:outline-none focus:ring-2 focus:ring-[#B08752]/20',
      className,
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export function FieldLabel({
  children,
  htmlFor,
  hint,
}: {
  children: React.ReactNode;
  htmlFor?: string;
  hint?: string;
}) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between gap-2">
      <label
        htmlFor={htmlFor}
        className="text-xs font-medium text-[#686056]"
      >
        {children}
      </label>
      {hint ? <span className="text-[11px] text-[#686056]/75">{hint}</span> : null}
    </div>
  );
}
