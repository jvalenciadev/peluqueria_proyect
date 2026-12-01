export type EstadoTicket =
  | 'ESPERANDO'
  | 'LLAMADO'
  | 'EN_ATENCION'
  | 'PAUSADO'
  | 'COMPLETADO'
  | 'NO_ASISTIO'
  | 'CANCELADO';

export type TicketAction =
  | 'llamar'
  | 'iniciar'
  | 'pausar'
  | 'reanudar'
  | 'completar'
  | 'no-asistio'
  | 'cancelar'
  | 'transferir';

const ALLOWED_TRANSITIONS: Record<EstadoTicket, TicketAction[]> = {
  ESPERANDO: ['llamar', 'iniciar', 'cancelar', 'transferir'],
  LLAMADO: ['iniciar', 'no-asistio', 'cancelar', 'transferir'],
  EN_ATENCION: ['pausar', 'completar', 'transferir'],
  PAUSADO: ['reanudar', 'completar', 'cancelar'],
  COMPLETADO: [],
  NO_ASISTIO: [],
  CANCELADO: [],
};

export function getAllowedTicketActions(estado: EstadoTicket): TicketAction[] {
  return ALLOWED_TRANSITIONS[estado] ?? [];
}

export function canExecuteTicketAction(
  estado: EstadoTicket,
  action: TicketAction,
): boolean {
  return getAllowedTicketActions(estado).includes(action);
}

export const ESTADO_TICKET_LABELS: Record<EstadoTicket, string> = {
  ESPERANDO: 'En espera',
  LLAMADO: 'Llamado a silla',
  EN_ATENCION: 'En atención',
  PAUSADO: 'Pausado',
  COMPLETADO: 'Completado',
  NO_ASISTIO: 'No asistió',
  CANCELADO: 'Cancelado',
};

export function formatEtaMinutes(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || minutes <= 0) {
    return 'Inmediato';
  }
  if (minutes < 60) {
    return `${Math.round(minutes)} min`;
  }
  const hours = Math.floor(minutes / 60);
  const rem = Math.round(minutes % 60);
  return rem === 0 ? `${hours} h` : `${hours} h ${rem} min`;
}

export function isActiveQueueState(estado: EstadoTicket): boolean {
  return (
    estado === 'ESPERANDO' ||
    estado === 'LLAMADO' ||
    estado === 'EN_ATENCION' ||
    estado === 'PAUSADO'
  );
}

export interface AttendanceTimingInput {
  estado: EstadoTicket;
  iniciado_en?: string | null;
  pausado_en?: string | null;
  segundos_pausados?: number | null;
}

/**
 * Calcula los segundos reales transcurridos del servicio en sillón según
 * docs/04-algoritmos-de-colas.md y docs/api_consulta.md:
 * - Antes de iniciar atención (ESPERANDO / LLAMADO o sin iniciado_en): 0s (arranca en 00:00 al sentar).
 * - EN_ATENCION: (ahora - iniciado_en) - segundos_pausados.
 * - PAUSADO: congelado en (pausado_en - iniciado_en) - segundos_pausados.
 */
export function calculateAttendanceElapsedSeconds(
  ticket: AttendanceTimingInput,
  nowMs: number = Date.now(),
): number {
  if (
    (ticket.estado !== 'EN_ATENCION' && ticket.estado !== 'PAUSADO') ||
    !ticket.iniciado_en
  ) {
    return 0;
  }

  const startMs = Date.parse(ticket.iniciado_en);
  if (Number.isNaN(startMs)) return 0;

  let endMs = nowMs;
  if (ticket.estado === 'PAUSADO' && ticket.pausado_en) {
    const pausedMs = Date.parse(ticket.pausado_en);
    if (!Number.isNaN(pausedMs)) {
      endMs = pausedMs;
    }
  }

  const rawSeconds = Math.floor((endMs - startMs) / 1000);
  const pausedOffset = ticket.segundos_pausados ?? 0;
  return Math.max(0, rawSeconds - pausedOffset);
}

export function formatStopwatchSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}
