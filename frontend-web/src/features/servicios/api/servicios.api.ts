import { httpClient } from '@/core/infrastructure/http/axios-client';
import { API_ENDPOINTS } from '@/core/infrastructure/http/endpoints';

export interface CategoriaServicio {
  id: string;
  nombre: string;
  descripcion?: string | null;
  orden?: number;
}

export interface ServicioItem {
  id: string;
  categoria_id?: string | null;
  nombre: string;
  descripcion?: string | null;
  precio_base: string | number;
  duracion_base_min: number;
  esta_activo?: boolean;
}

export const serviciosApi = {
  listarCategorias() {
    return httpClient.get<CategoriaServicio[]>(API_ENDPOINTS.servicios.categorias);
  },
  crearCategoria(body: { nombre: string; descripcion?: string; orden?: number }) {
    return httpClient.post<CategoriaServicio>(
      API_ENDPOINTS.servicios.categorias,
      body,
    );
  },
  listarServicios() {
    return httpClient.get<ServicioItem[]>(API_ENDPOINTS.servicios.base);
  },
  crearServicio(body: {
    categoria_id?: string;
    nombre: string;
    descripcion?: string;
    precio_base: number;
    duracion_base_min: number;
  }) {
    return httpClient.post<ServicioItem>(API_ENDPOINTS.servicios.base, body);
  },
  overrideEstablecimiento(
    servicioId: string,
    estId: string,
    body: {
      precio_personalizado?: number;
      duracion_personalizada_min?: number;
      esta_activo?: boolean;
    },
  ) {
    return httpClient.put(
      API_ENDPOINTS.servicios.overrideEstablecimiento(servicioId, estId),
      body,
    );
  },
  overrideEmpleado(
    servicioId: string,
    empId: string,
    body: {
      precio_personalizado?: number;
      duracion_personalizada_min?: number;
      esta_activo?: boolean;
    },
  ) {
    return httpClient.put(
      API_ENDPOINTS.servicios.overrideEmpleado(servicioId, empId),
      body,
    );
  },
};
