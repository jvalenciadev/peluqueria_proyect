import { AlertTriangle, Inbox } from 'lucide-react';
import { extractErrorMessage } from '@/core/infrastructure/http/api-envelope';
import { Button } from '@/shared/ui/button';

export function LoadingLedger({ label = 'Cargando información...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-sm border border-[#D9CFC0] bg-[#FFFDF9] px-6 py-12 text-center">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#A67C46] border-t-transparent" />
      <p className="mt-3 text-xs uppercase tracking-widest text-[#5E554B]">{label}</p>
    </div>
  );
}

export function ErrorBanner({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-start justify-between gap-3 rounded-sm border border-[#9E3B33]/40 bg-[#9E3B33]/8 p-4 sm:flex-row sm:items-center">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#9E3B33]" />
        <p className="text-sm text-[#9E3B33]">{extractErrorMessage(error)}</p>
      </div>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Reintentar
        </Button>
      ) : null}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-sm border border-dashed border-[#D9CFC0] bg-[#FFFDF9]/70 px-6 py-12 text-center">
      <Inbox className="h-8 w-8 text-[#A67C46]/70" />
      <h4 className="font-display mt-3 text-xl font-semibold text-[#181411]">
        {title}
      </h4>
      <p className="mt-1 max-w-md text-xs text-[#5E554B]">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
