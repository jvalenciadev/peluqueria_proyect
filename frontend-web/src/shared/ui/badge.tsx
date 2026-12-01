import * as React from 'react';
import { cn } from '@/shared/utils/cn';

type BadgeTone = 'neutral' | 'brass' | 'open' | 'called' | 'danger';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-[#EFEAE0] text-[#686056]',
  brass: 'bg-[#B08752]/14 text-[#856233]',
  open: 'bg-[#294D3E]/12 text-[#294D3E]',
  called: 'bg-[#B86B23]/14 text-[#935316]',
  danger: 'bg-[#9B362E]/12 text-[#9B362E]',
};

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-wide',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
