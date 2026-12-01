import { describe, expect, it } from 'vitest';
import { ApiError, extractErrorMessage } from '../api-envelope';

describe('Infrastructure — ApiError & Envelope helpers', () => {
  it('constructs ApiError with status, errorTipo, and detalles', () => {
    const err = new ApiError(409, 'Cupo ocupado', 'CONFLICTO_COLA', [
      { campo: 'empleado_id', motivo: 'En pausa' },
    ]);
    expect(err.status).toBe(409);
    expect(err.errorTipo).toBe('CONFLICTO_COLA');
    expect(err.detalles).toHaveLength(1);
    expect(extractErrorMessage(err)).toBe('Cupo ocupado');
  });

  it('extracts fallback message cleanly for unknown errors', () => {
    expect(extractErrorMessage(new Error('Fallo local'))).toBe('Fallo local');
    expect(extractErrorMessage('unexpected')).toContain('error inesperado');
  });
});
