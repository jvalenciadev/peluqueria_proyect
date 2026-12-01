import { httpClient } from '@/core/infrastructure/http/axios-client';
import { API_ENDPOINTS } from '@/core/infrastructure/http/endpoints';

export interface EmpleadoItem {
  id: string;
  nombres: string;
  apellidos: string;
  nombre_publico: string;
  especialidad?: string | null;
  telefono?: string | null;
  estado_laboral?: string;
  disponible_para_cola: boolean;
}

export interface HorarioEmpleado {
  id: string;
  establecimiento_id: string;
  dia_semana: number;
  hora_inicio: string;
  hora_fin: string;
  es_descanso: boolean;
}

export interface AusenciaEmpleado {
  id: string;
  establecimiento_id: string;
  tipo_ausencia: string;
  inicia_en: string;
  termina_en: string;
  notas?: string | null;
}

export const empleadosApi = {
  listar() {
    return httpClient.get<EmpleadoItem[]>(API_ENDPOINTS.empleados.base);
  },
  crear(body: {
    nombres: string;
    apellidos: string;
    nombre_publico: string;
    especialidad?: string;
    establecimiento_ids?: string[];
  }) {
    return httpClient.post<EmpleadoItem>(API_ENDPOINTS.empleados.base, body);
  },
  cambiarDisponibilidadCola(id: string, disponible_para_cola: boolean) {
    return httpClient.put(API_ENDPOINTS.empleados.disponibilidadCola(id), {
      disponible_para_cola,
    });
  },
  listarHorarios(id: string) {
    return httpClient.get<HorarioEmpleado[]>(API_ENDPOINTS.empleados.horarios(id));
  },
  crearHorario(
    id: string,
    body: {
      establecimiento_id: string;
      dia_semana: number;
      hora_inicio: string;
      hora_fin: string;
      es_descanso: boolean;
    },
  ) {
    return httpClient.post(API_ENDPOINTS.empleados.horarios(id), body);
  },
  listarAusencias(id: string) {
    return httpClient.get<AusenciaEmpleado[]>(API_ENDPOINTS.empleados.ausencias(id));
  },
  crearAusencia(
    id: string,
    body: {
      establecimiento_id: string;
      tipo_ausencia: string;
      inicia_en: string;
      termina_en: string;
      notas?: string;
    },
  ) {
    return httpClient.post(API_ENDPOINTS.empleados.ausencias(id), body);
  },
};
