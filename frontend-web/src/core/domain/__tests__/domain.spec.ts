import { describe, expect, it } from 'vitest';
import {
  calculateBalancePending,
  calculateChangeDue,
  calculateLineSubtotal,
  formatBob,
} from '../money';
import {
  calculateAttendanceElapsedSeconds,
  canExecuteTicketAction,
  formatEtaMinutes,
  formatStopwatchSeconds,
  isActiveQueueState,
} from '../queue';
import { calculateLoyaltyProgress } from '../permissions';
import { decodeJwtClaims } from '../auth.types';

describe('Core Domain — Money & POS (BOB)', () => {
  it('formats Bolivianos with tabular two-decimal precision', () => {
    expect(formatBob(45)).toBe('Bs 45.00');
    expect(formatBob('120.5')).toBe('Bs 120.50');
    expect(formatBob(null)).toBe('Bs 0.00');
  });

  it('calculates line subtotals, pending balances, and change due accurately', () => {
    expect(calculateLineSubtotal(3, 35)).toBe(105);
    expect(calculateChangeDue(100, 120)).toBe(20);
    expect(calculateChangeDue(100, 80)).toBe(0);
    expect(calculateBalancePending(100, 65)).toBe(35);
  });
});

describe('Core Domain — Smart Queue State Machine', () => {
  it('validates allowed transitions per ticket state', () => {
    expect(canExecuteTicketAction('ESPERANDO', 'llamar')).toBe(true);
    expect(canExecuteTicketAction('ESPERANDO', 'completar')).toBe(false);
    expect(canExecuteTicketAction('EN_ATENCION', 'completar')).toBe(true);
    expect(canExecuteTicketAction('PAUSADO', 'reanudar')).toBe(true);
    expect(canExecuteTicketAction('COMPLETADO', 'llamar')).toBe(false);
  });

  it('formats ETA minutes cleanly', () => {
    expect(formatEtaMinutes(0)).toBe('Inmediato');
    expect(formatEtaMinutes(18)).toBe('18 min');
    expect(formatEtaMinutes(75)).toBe('1 h 15 min');
  });

  it('distinguishes active queue states', () => {
    expect(isActiveQueueState('LLAMADO')).toBe(true);
    expect(isActiveQueueState('COMPLETADO')).toBe(false);
  });

  it('starts service stopwatch at 00:00 on iniciar, subtracts pauses, and freezes when paused', () => {
    const startIso = '2026-12-01T05:00:00.000Z';
    const pausedAtIso = '2026-12-01T05:02:30.000Z';

    // LLAMADO (aún sin iniciar atención) debe mostrar 00:00 aunque haya sido creado antes
    expect(
      calculateAttendanceElapsedSeconds(
        { estado: 'LLAMADO', iniciado_en: null },
        Date.parse(startIso) + 90_000,
      ),
    ).toBe(0);

    // Recién sentado -> 00:00
    expect(
      calculateAttendanceElapsedSeconds(
        { estado: 'EN_ATENCION', iniciado_en: startIso, segundos_pausados: 0 },
        Date.parse(startIso),
      ),
    ).toBe(0);

    // Pausado -> congelado en 02:30 sin importar el tiempo actual posterior
    expect(
      calculateAttendanceElapsedSeconds(
        {
          estado: 'PAUSADO',
          iniciado_en: startIso,
          pausado_en: pausedAtIso,
          segundos_pausados: 0,
        },
        Date.parse('2026-12-01T05:10:00.000Z'),
      ),
    ).toBe(150);

    // Reanudado luego de 60s pausados tras 5 minutos desde inicio -> 4 minutos efectivos (04:00)
    expect(
      calculateAttendanceElapsedSeconds(
        {
          estado: 'EN_ATENCION',
          iniciado_en: startIso,
          pausado_en: null,
          segundos_pausados: 60,
        },
        Date.parse('2026-12-01T05:05:00.000Z'),
      ),
    ).toBe(240);

    expect(formatStopwatchSeconds(0)).toBe('00:00');
    expect(formatStopwatchSeconds(72)).toBe('01:12');
    expect(formatStopwatchSeconds(3661)).toBe('01:01:01');
  });
});

describe('Core Domain — Loyalty & JWT Helpers', () => {
  it('computes 15-cut loyalty card progress', () => {
    expect(calculateLoyaltyProgress(4, 15)).toEqual({
      current: 4,
      target: 15,
      percentage: 27,
      remaining: 11,
    });
    expect(calculateLoyaltyProgress(15, 15).remaining).toBe(0);
  });

  it('decodes JWT claims safely without throwing on malformed input', () => {
    const payload = Buffer.from(
      JSON.stringify({ sub: 'u1', correo: 'a@b.bo', es_admin_global: true }),
    ).toString('base64url');
    const claims = decodeJwtClaims(`header.${payload}.sig`);
    expect(claims?.es_admin_global).toBe(true);
    expect(decodeJwtClaims('invalid')).toBeNull();
  });
});
