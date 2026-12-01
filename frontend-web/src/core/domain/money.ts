export const TIPOS_PAGO_CLIENTE = [
  'EFECTIVO',
  'QR_SIMPLE',
  'TIGO_MONEY',
  'TARJETA_DEBITO',
  'TARJETA_CREDITO',
  'TRANSFERENCIA_BANCARIA',
] as const;

export type TipoPagoCliente = (typeof TIPOS_PAGO_CLIENTE)[number];

export const LABELS_TIPO_PAGO: Record<TipoPagoCliente, string> = {
  EFECTIVO: 'Efectivo',
  QR_SIMPLE: 'QR Simple',
  TIGO_MONEY: 'Tigo Money',
  TARJETA_DEBITO: 'Tarjeta Débito',
  TARJETA_CREDITO: 'Tarjeta Crédito',
  TRANSFERENCIA_BANCARIA: 'Transferencia Bancaria',
};

export function toNumericAmount(value: number | string | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const parsed = typeof value === 'number' ? value : Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatBob(value: number | string | null | undefined): string {
  const amount = toNumericAmount(value);
  return `Bs ${amount.toFixed(2)}`;
}

export function formatUsd(value: number | string | null | undefined): string {
  const amount = toNumericAmount(value);
  return `$${amount.toFixed(2)}`;
}

export function calculateLineSubtotal(
  cantidad: number,
  precioUnitario: number | string,
): number {
  const unit = toNumericAmount(precioUnitario);
  if (cantidad <= 0 || unit < 0) return 0;
  return Math.round(cantidad * unit * 100) / 100;
}

export function calculateChangeDue(
  totalOrden: number | string,
  pagosAcumulados: number | string,
): number {
  const total = toNumericAmount(totalOrden);
  const pagado = toNumericAmount(pagosAcumulados);
  if (pagado <= total) return 0;
  return Math.round((pagado - total) * 100) / 100;
}

export function calculateBalancePending(
  totalOrden: number | string,
  pagosAcumulados: number | string,
): number {
  const total = toNumericAmount(totalOrden);
  const pagado = toNumericAmount(pagosAcumulados);
  if (pagado >= total) return 0;
  return Math.round((total - pagado) * 100) / 100;
}
