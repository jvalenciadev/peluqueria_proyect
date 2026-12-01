'use client';

import * as React from 'react';
import { Clock, Scissors, User } from 'lucide-react';
import {
  calculateAttendanceElapsedSeconds,
  ESTADO_TICKET_LABELS,
  formatEtaMinutes,
  formatStopwatchSeconds,
  type EstadoTicket,
} from '@/core/domain/queue';
import { formatBob } from '@/core/domain/money';
import { Badge } from './badge';
import { cn } from '@/shared/utils/cn';

export interface TicketPassProps {
  numeroTicket: string;
  estado: EstadoTicket;
  posicionCola?: number | null;
  etaMinutos?: number | null;
  barberoNombre?: string | null;
  clienteNombre?: string | null;
  sucursalNombre?: string | null;
  precioTotal?: number | string | null;
  duracionMin?: number | null;
  iniciadoEn?: string | null;
  pausadoEn?: string | null;
  segundosPausados?: number;
  className?: string;
  actions?: React.ReactNode;
}

function resolveBadgeTone(estado: EstadoTicket) {
  switch (estado) {
    case 'LLAMADO':
      return 'called';
    case 'EN_ATENCION':
      return 'open';
    case 'CANCELADO':
    case 'NO_ASISTIO':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function BarberTicketPass({
  numeroTicket,
  estado,
  posicionCola,
  etaMinutos,
  barberoNombre,
  clienteNombre,
  sucursalNombre,
  precioTotal,
  duracionMin,
  iniciadoEn,
  pausadoEn,
  segundosPausados,
  className,
  actions,
}: TicketPassProps) {
  const isCalled = estado === 'LLAMADO';
  const [elapsedText, setElapsedText] = React.useState(() =>
    formatStopwatchSeconds(
      calculateAttendanceElapsedSeconds({
        estado,
        iniciado_en: iniciadoEn,
        pausado_en: pausadoEn,
        segundos_pausados: segundosPausados,
      }),
    ),
  );

  React.useEffect(() => {
    const sync = () => {
      setElapsedText(
        formatStopwatchSeconds(
          calculateAttendanceElapsedSeconds({
            estado,
            iniciado_en: iniciadoEn,
            pausado_en: pausadoEn,
            segundos_pausados: segundosPausados,
          }),
        ),
      );
    };
    sync();
    if (estado !== 'EN_ATENCION') return undefined;
    const t = setInterval(sync, 1000);
    return () => clearInterval(t);
  }, [estado, iniciadoEn, pausadoEn, segundosPausados]);

  return (
    <article
      className={cn(
        'ticket-pass-notches rounded-lg border border-[#E4DDD0] bg-[#FFFFFF] p-5 shadow-[0_2px_8px_rgba(22,20,18,0.04)]',
        isCalled && 'border-[#B08752] animate-brass-pulse',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3 border-b border-dashed border-[#E4DDD0] pb-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#686056]">
            {sucursalNombre ?? 'Pase de Turno'}
          </p>
          <p className="font-mono-tabular mt-1 text-3xl font-semibold tracking-tight text-[#161412]">
            {numeroTicket}
          </p>
        </div>
        <Badge tone={resolveBadgeTone(estado)}>
          {ESTADO_TICKET_LABELS[estado] ?? estado}
        </Badge>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-[#686056]">
        <div className="flex items-center gap-2">
          <User className="h-3.5 w-3.5 text-[#B08752]" />
          <span className="truncate font-medium text-[#161412]">
            {clienteNombre ?? 'Cliente'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Scissors className="h-3.5 w-3.5 text-[#B08752]" />
          <span className="truncate">{barberoNombre ?? 'Barbero asignado'}</span>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="h-3.5 w-3.5 text-[#B08752]" />
          <span className="font-mono-tabular">
            {estado === 'EN_ATENCION'
              ? `En corte · ${elapsedText}`
              : estado === 'PAUSADO'
                ? `Pausado · ${elapsedText}`
                : etaMinutos !== undefined && etaMinutos !== null
                  ? `ETA ${formatEtaMinutes(etaMinutos)}`
                  : duracionMin
                    ? `${duracionMin} min`
                    : '00:00'}
          </span>
        </div>
        <div className="flex items-center justify-end gap-2">
          {posicionCola ? (
            <span className="font-mono-tabular rounded-full bg-[#EFEAE0] px-2.5 py-0.5 text-[11px] font-medium text-[#161412]">
              Posición #{posicionCola}
            </span>
          ) : null}
          {precioTotal !== undefined && precioTotal !== null ? (
            <span className="font-mono-tabular font-semibold text-[#161412]">
              {formatBob(precioTotal)}
            </span>
          ) : null}
        </div>
      </div>

      {actions ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#EFEAE0] pt-3">
          {actions}
        </div>
      ) : null}
    </article>
  );
}
