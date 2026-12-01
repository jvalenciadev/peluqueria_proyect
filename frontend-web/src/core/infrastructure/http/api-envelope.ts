export interface ApiMeta {
  servidor_tiempo: string;
  version_api: string;
}

export interface ApiEnvelope<T> {
  exito: boolean;
  codigo: number;
  datos: T;
  mensaje?: string;
  meta?: ApiMeta;
}

export interface PaginatedPayload<T> {
  datos: T[];
  total: number;
  pagina: number;
  limite: number;
}

export function extractList<T>(res: PaginatedPayload<T> | T[] | null | undefined): T[] {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.datos)) return res.datos;
  return [];
}

export interface ApiErrorDetail {
  campo?: string;
  motivo?: string;
}

export interface ApiErrorPayload {
  exito?: false;
  codigo?: number;
  statusCode?: number;
  error_tipo?: string;
  mensaje?: string | string[];
  message?: string | string[];
  detalles?: ApiErrorDetail[];
}

export class ApiError extends Error {
  readonly status: number;
  readonly errorTipo: string;
  readonly detalles: ApiErrorDetail[];

  constructor(
    status: number,
    message: string,
    errorTipo = 'API_ERROR',
    detalles: ApiErrorDetail[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errorTipo = errorTipo;
    this.detalles = detalles;
  }
}

export function extractErrorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Ocurrió un error inesperado al comunicarse con el servidor.';
}
