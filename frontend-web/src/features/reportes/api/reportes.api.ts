import { httpClient } from '@/core/infrastructure/http/axios-client';
import { API_ENDPOINTS } from '@/core/infrastructure/http/endpoints';

export const reportesApi = {
  dashboard() {
    return httpClient.get<Record<string, unknown>>(API_ENDPOINTS.reportes.dashboard);
  },
  ingresos() {
    return httpClient.get<unknown>(API_ENDPOINTS.reportes.ingresos);
  },
  ocupacion() {
    return httpClient.get<unknown[]>(API_ENDPOINTS.reportes.ocupacion);
  },
  stockBajo() {
    return httpClient.get<unknown[]>(API_ENDPOINTS.reportes.stockBajo);
  },
  ventasPeriodo() {
    return httpClient.get<unknown[]>(API_ENDPOINTS.reportes.ventasPeriodo);
  },
  horasPico() {
    return httpClient.get<unknown[]>(API_ENDPOINTS.reportes.horasPico);
  },
  rentabilidadServicios() {
    return httpClient.get<unknown[]>(API_ENDPOINTS.reportes.rentabilidadServicios);
  },
  rendimientoBarberos(params?: {
    establecimiento_id?: string;
    desde?: string;
    hasta?: string;
  }) {
    return httpClient.get<unknown[]>(
      API_ENDPOINTS.reportes.rendimientoBarberos,
      { params },
    );
  },
};
