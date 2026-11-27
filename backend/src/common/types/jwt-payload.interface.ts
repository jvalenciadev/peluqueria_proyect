export type RolSistema =
  | 'SUPERADMIN'
  | 'DUENO'
  | 'ADMIN'
  | 'ENCARGADO_SUCURSAL'
  | 'CAJERO'
  | 'EMPLEADO'
  | 'CONTADOR'
  | 'CLIENTE';

export type TipoUsuario = 'CLIENTE' | 'EMPLEADO' | 'SUPERADMIN';

export interface JwtPayload {
  sub: string;
  correo: string;
  es_admin_global: boolean;
  tipo?: TipoUsuario;
  jti: string;
  iat?: number;
  exp?: number;
}

export interface AuthenticatedRequestUser extends JwtPayload {
  negocioId?: string;
  rolId?: string;
  rolCodigo?: string;
}
