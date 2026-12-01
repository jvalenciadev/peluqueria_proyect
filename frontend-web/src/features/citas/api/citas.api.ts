import { httpClient } from '@/core/infrastructure/http/axios-client';
import { API_ENDPOINTS } from '@/core/infrastructure/http/endpoints';

export interface CitaItem {
  id: string;
  establecimiento_id: string;
  empleado_id: string;
  inicio_programado: string;
  fin_programado?: string;
  estado: string;
  nombre_invitado?: string | null;
  telefono_invitado?: string | null;
  empleados?: { id: string; nombre_publico: string } | null;
  clientes?: { usuarios?: { nombre_completo: string } } | null;
}

export const citasApi = {
  listar(establecimiento_id: string) {
    return httpClient.get<CitaItem[]>(API_ENDPOINTS.citas.base, {
      params: { establecimiento_id },
    });
  },
  disponibilidad(params: {
    establecimiento_id: string;
    empleado_id: string;
    fecha: string;
  }) {
    return httpClient.get<unknown[]>(API_ENDPOINTS.citas.disponibilidad, { params });
  },
  crear(body: {
    establecimiento_id: string;
    empleado_id: string;
    inicio_programado: string;
    fin_programado: string;
    nombre_invitado?: string;
    telefono_invitado?: string;
    notas?: string;
  }) {
    return httpClient.post<CitaItem>(API_ENDPOINTS.citas.base, body);
  },
  reprogramar(id: string, nueva_fecha_hora_inicio: string) {
    return httpClient.patch(API_ENDPOINTS.citas.reprogramar(id), {
      nueva_fecha_hora_inicio,
    });
  },
  cancelar(id: string, motivo: string) {
    return httpClient.patch(API_ENDPOINTS.citas.cancelar(id), { motivo });
  },
  checkin(id: string) {
    return httpClient.post(API_ENDPOINTS.citas.checkin(id), {});
  },
};
