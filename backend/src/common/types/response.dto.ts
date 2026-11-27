export interface ApiMeta {
  servidor_tiempo: string;
  version_api: string;
}

export interface ApiResponseDto<T> {
  exito: true;
  codigo: number;
  mensaje?: string;
  datos: T;
  meta: ApiMeta;
}

export interface ApiErrorDetail {
  campo?: string;
  motivo: string;
}

export interface ApiErrorDto {
  exito: false;
  codigo: number;
  error_tipo: string;
  mensaje: string;
  detalles?: ApiErrorDetail[];
  meta: {
    servidor_tiempo: string;
    ruta?: string;
  };
}
