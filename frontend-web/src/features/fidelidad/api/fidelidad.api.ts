import { httpClient } from '@/core/infrastructure/http/axios-client';
import { API_ENDPOINTS } from '@/core/infrastructure/http/endpoints';

export const fidelidadApi = {
  listarReglas() {
    return httpClient.get<
      Array<{
        id: string;
        nombre: string;
        servicios_requeridos: number;
        porcentaje_descuento: string | number;
        dias_vigencia: number;
      }>
    >(API_ENDPOINTS.fidelidad.reglas);
  },
  crearRegla(body: {
    nombre: string;
    servicios_requeridos: number;
    porcentaje_descuento: string;
    dias_vigencia: number;
  }) {
    return httpClient.post(API_ENDPOINTS.fidelidad.reglas, body);
  },
  reembolsosPendientes() {
    return httpClient.get<Array<Record<string, unknown>>>(
      API_ENDPOINTS.fidelidad.reembolsosPendientes,
      { skipTenant: true },
    );
  },
  marcarPagado(canjeId: string) {
    return httpClient.post(
      API_ENDPOINTS.fidelidad.marcarPagado(canjeId),
      {},
      { skipTenant: true },
    );
  },
};
