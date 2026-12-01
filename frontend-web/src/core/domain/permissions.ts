export function hasPermiso(
  permisos: string[] | undefined,
  required: string | string[],
): boolean {
  if (!permisos || permisos.length === 0) return true; // Fallback permisivo si aún no se cargaron permisos detallados
  const list = Array.isArray(required) ? required : [required];
  return list.some((perm) => permisos.includes(perm));
}

export const DEFAULT_LOYALTY_TARGET = 15;

export function calculateLoyaltyProgress(
  completedCount: number,
  target = DEFAULT_LOYALTY_TARGET,
): { current: number; target: number; percentage: number; remaining: number } {
  const safeTarget = Math.max(1, target);
  const clamped = Math.max(0, completedCount % safeTarget);
  const remaining = completedCount > 0 && clamped === 0 ? 0 : safeTarget - clamped;
  const percentage = Math.min(100, Math.round((clamped / safeTarget) * 100));
  return { current: clamped, target: safeTarget, percentage, remaining };
}
