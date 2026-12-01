export type RolCodigo =
  | 'DUENO'
  | 'ADMIN'
  | 'CAJERO'
  | 'EMPLEADO'
  | 'RECEPCIONISTA'
  | 'CLIENTE';

export interface TokenPair {
  token_acceso: string;
  token_refresco: string;
  expira_en: number;
}

export interface JwtUserClaims {
  sub: string;
  correo: string;
  es_admin_global: boolean;
  jti?: string;
  exp?: number;
}

export interface UserProfile {
  id: string;
  nombre_completo: string;
  correo: string;
  telefono: string | null;
  url_avatar: string | null;
  ultimo_acceso_en: string | null;
  creado_en: string;
}

export interface TenantWorkspace {
  negocio_id: string;
  negocio_nombre: string;
  establecimiento_id?: string;
  establecimiento_nombre?: string;
  slug?: string;
}

export function decodeJwtClaims(token: string | null): JwtUserClaims | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[1]) return null;
  try {
    const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
    const json = typeof window !== 'undefined'
      ? atob(padded)
      : Buffer.from(padded, 'base64').toString('utf8');
    return JSON.parse(json) as JwtUserClaims;
  } catch {
    return null;
  }
}
