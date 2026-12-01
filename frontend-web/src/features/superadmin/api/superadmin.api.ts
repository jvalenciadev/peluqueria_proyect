import { httpClient } from '@/core/infrastructure/http/axios-client';
import { API_ENDPOINTS } from '@/core/infrastructure/http/endpoints';
import { extractList, type PaginatedPayload } from '@/core/infrastructure/http/api-envelope';

export interface NegocioSuperadmin {
  id: string;
  nombre: string;
  slug: string;
  estado: string;
  correo?: string | null;
  creado_en: string;
}

export interface AuditoriaLogItem {
  id: string;
  tabla_afectada: string;
  accion?: string;
  operacion?: string;
  registro_id?: string;
  datos_anteriores?: Record<string, unknown> | null;
  datos_nuevos?: Record<string, unknown> | null;
  creado_en: string;
}

export const superadminApi = {
  metricas() {
    return httpClient.get<Record<string, unknown>>(
      API_ENDPOINTS.superadmin.metricas,
      { skipTenant: true },
    );
  },
  async negocios(): Promise<NegocioSuperadmin[]> {
    const res = await httpClient.get<
      PaginatedPayload<NegocioSuperadmin> | NegocioSuperadmin[]
    >(API_ENDPOINTS.superadmin.negocios, { skipTenant: true });
    return extractList(res);
  },
  cambiarEstadoNegocio(id: string, estado: 'ACTIVO' | 'SUSPENDIDO') {
    return httpClient.patch(
      API_ENDPOINTS.superadmin.estadoNegocio(id),
      { estado },
      { skipTenant: true },
    );
  },
  extraCuotas(
    id: string,
    body: {
      extra_establecimientos?: number;
      extra_empleados?: number;
      extra_productos?: number;
    },
  ) {
    return httpClient.put(API_ENDPOINTS.superadmin.extraCuotas(id), body, {
      skipTenant: true,
    });
  },
  crearPlan(body: {
    codigo: string;
    nombre: string;
    precio_mensual: number;
    precio_anual: number;
    moneda: string;
    max_establecimientos: number;
    max_empleados: number;
  }) {
    return httpClient.post(API_ENDPOINTS.superadmin.planes, body, {
      skipTenant: true,
    });
  },
  async auditoria(negocioId?: string): Promise<AuditoriaLogItem[]> {
    const res = await httpClient.get<
      PaginatedPayload<AuditoriaLogItem> | AuditoriaLogItem[]
    >(API_ENDPOINTS.superadmin.auditoria, {
      headers: negocioId ? { 'X-Business-Id': negocioId } : undefined,
    });
    return extractList(res);
  },
  outboxPendientes(limite = 50) {
    return httpClient.get<Array<Record<string, unknown>>>(
      API_ENDPOINTS.superadmin.outboxPendientes,
      { params: { limite }, skipTenant: true },
    );
  },
  marcarOutboxProcesado(id: string) {
    return httpClient.post(
      API_ENDPOINTS.superadmin.outboxProcesado(id),
      {},
      { skipTenant: true },
    );
  },
};
