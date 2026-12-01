import { httpClient } from '@/core/infrastructure/http/axios-client';
import { API_ENDPOINTS } from '@/core/infrastructure/http/endpoints';
import { extractList, type PaginatedPayload } from '@/core/infrastructure/http/api-envelope';

export const comisionesApi = {
  verRegla(empleadoId: string) {
    return httpClient.get<{
      porcentaje_servicio: string | number;
      porcentaje_producto: string | number;
    } | null>(API_ENDPOINTS.comisiones.reglaEmpleado(empleadoId));
  },
  configurarRegla(
    empleadoId: string,
    body: { porcentaje_servicio: string; porcentaje_producto: string },
  ) {
    return httpClient.put(API_ENDPOINTS.comisiones.reglaEmpleado(empleadoId), body);
  },
  async listarComisiones(): Promise<Array<Record<string, unknown>>> {
    const res = await httpClient.get<
      PaginatedPayload<Record<string, unknown>> | Array<Record<string, unknown>>
    >(API_ENDPOINTS.comisiones.base);
    return extractList(res);
  },
  listarLiquidaciones() {
    return httpClient.get<Array<Record<string, unknown>>>(
      API_ENDPOINTS.comisiones.liquidaciones,
    );
  },
};
