import { httpClient } from '@/core/infrastructure/http/axios-client';
import { API_ENDPOINTS } from '@/core/infrastructure/http/endpoints';
import { extractList, type PaginatedPayload } from '@/core/infrastructure/http/api-envelope';

export interface CuponFidelidad {
  id: string;
  codigo?: string;
  codigo_cupon?: string;
  porcentaje_descuento?: string | number;
  estado: string;
  expira_en?: string | null;
}

export interface FavoritoItem {
  id: string;
  establecimiento_id: string;
  establecimientos?: {
    id: string;
    nombre: string;
    slug: string;
    direccion: string;
  };
}

export interface HistorialAtencionItem {
  id: string;
  numero_ticket?: string;
  estado?: string;
  precio_total?: string | number;
  creado_en: string;
  establecimientos?: { nombre: string; slug?: string };
}

export const clientesApi = {
  miPerfilCliente() {
    return httpClient.get<Record<string, unknown>>(API_ENDPOINTS.clientes.me, {
      skipTenant: true,
    });
  },
  favoritos() {
    return httpClient.get<FavoritoItem[]>(API_ENDPOINTS.clientes.favoritos);
  },
  agregarFavorito(establecimiento_id: string) {
    return httpClient.post(API_ENDPOINTS.clientes.favoritos, {
      establecimiento_id,
    });
  },
  async historialAtenciones(
    pagina = 1,
    limite = 20,
  ): Promise<HistorialAtencionItem[]> {
    const res = await httpClient.get<
      PaginatedPayload<HistorialAtencionItem> | HistorialAtencionItem[]
    >(API_ENDPOINTS.clientes.historialAtenciones, {
      params: { pagina, limite },
      skipTenant: true,
    });
    return extractList(res);
  },
  misCupones() {
    return httpClient.get<CuponFidelidad[]>(API_ENDPOINTS.clientes.misCupones, {
      skipTenant: true,
    });
  },
  listarClientesNegocio() {
    return httpClient.get<
      Array<{ id: string; usuarios?: { nombre_completo: string; telefono?: string } }>
    >(API_ENDPOINTS.clientes.base);
  },
};
