import { Scissors } from 'lucide-react';
import { calculateLoyaltyProgress } from '@/core/domain/permissions';
import { cn } from '@/shared/utils/cn';

export function LoyaltyPunchCard({
  completedCount,
  target = 15,
  title = 'Programa Fidelidad Nacional',
}: {
  completedCount: number;
  target?: number;
  title?: string;
}) {
  const { current, remaining } = calculateLoyaltyProgress(completedCount, target);
  const stamps = Array.from({ length: target }, (_, idx) => idx < current);

  return (
    <div className="rounded-sm border border-[#D9CFC0] bg-[#FFFDF9] p-5">
      <div className="flex items-baseline justify-between gap-3 border-b border-[#ECE5D8] pb-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A67C46]">
            Atelier Pass
          </p>
          <h4 className="font-display text-xl font-semibold text-[#181411]">
            {title}
          </h4>
        </div>
        <span className="font-mono-tabular text-sm font-semibold text-[#181411]">
          {current}/{target}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-5 gap-2.5 sm:grid-cols-5">
        {stamps.map((stamped, index) => (
          <div
            key={index}
            className={cn(
              'flex h-10 items-center justify-center rounded-sm border text-xs transition-colors',
              stamped
                ? 'border-[#A67C46] bg-[#A67C46]/15 text-[#8C6534]'
                : 'border-dashed border-[#D9CFC0] bg-[#F6F2EA]/60 text-[#5E554B]/50',
            )}
          >
            {stamped ? (
              <Scissors className="h-4 w-4" />
            ) : (
              <span className="font-mono-tabular">{index + 1}</span>
            )}
          </div>
        ))}
      </div>

      <p className="mt-4 text-xs text-[#5E554B]">
        {remaining === 0
          ? 'Has completado tu tarjeta. Tu próximo corte elegible puede canjearse con cupón.'
          : `Te faltan ${remaining} visitas completadas para desbloquear tu corte de cortesía.`}
      </p>
    </div>
  );
}
