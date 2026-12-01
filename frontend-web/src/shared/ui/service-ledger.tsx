import * as React from 'react';
import { formatBob } from '@/core/domain/money';
import { cn } from '@/shared/utils/cn';

export interface ServiceLedgerItem {
  id: string;
  nombre: string;
  descripcion?: string | null;
  duracionMin: number;
  precio: number | string;
  badge?: string | null;
}

export function ServiceLedger({
  items,
  selectedIds,
  onToggle,
  className,
}: {
  items: ServiceLedgerItem[];
  selectedIds?: string[];
  onToggle?: (item: ServiceLedgerItem) => void;
  className?: string;
}) {
  return (
    <div className={cn('divide-y divide-[#ECE5D8]', className)}>
      {items.map((item) => {
        const selected = selectedIds?.includes(item.id) ?? false;
        const InteractiveTag = onToggle ? 'button' : 'div';
        return (
          <InteractiveTag
            key={item.id}
            type={onToggle ? 'button' : undefined}
            onClick={onToggle ? () => onToggle(item) : undefined}
            className={cn(
              'flex w-full items-baseline justify-between gap-4 py-3 text-left transition-colors',
              onToggle && 'cursor-pointer px-3 hover:bg-[#ECE5D8]/60',
              selected && 'bg-[#A67C46]/10 px-3',
            )}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <span className="font-medium text-[#181411]">{item.nombre}</span>
                {item.badge ? (
                  <span className="text-[10px] uppercase tracking-wider text-[#A67C46]">
                    {item.badge}
                  </span>
                ) : null}
                <span className="hidden flex-1 border-b border-dotted border-[#D9CFC0] sm:inline-block" />
              </div>
              {item.descripcion ? (
                <p className="mt-0.5 line-clamp-1 text-xs text-[#5E554B]">
                  {item.descripcion}
                </p>
              ) : null}
            </div>

            <div className="flex shrink-0 items-baseline gap-3">
              <span className="font-mono-tabular text-xs text-[#5E554B]">
                {item.duracionMin} min
              </span>
              <span className="font-mono-tabular text-sm font-semibold text-[#181411]">
                {formatBob(item.precio)}
              </span>
            </div>
          </InteractiveTag>
        );
      })}
    </div>
  );
}
