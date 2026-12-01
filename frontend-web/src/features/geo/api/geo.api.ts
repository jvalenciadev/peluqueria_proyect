import { httpClient } from '@/core/infrastructure/http/axios-client';
import { API_ENDPOINTS } from '@/core/infrastructure/http/endpoints';

export interface EstablecimientoCercano {
  id: string;
  negocio_id: string;
  nombre: string;
  slug: string;
  direccion: string;
  ciudad_id: string;
  ciudad_nombre: string;
  latitud: number;
  longitud: number;
  telefono: string;
  calificacion_promedio: number;
  cantidad_resenas: number;
  distancia_metros: number | null;
}

export interface PaisItem {
  id: string;
  codigo_iso: string;
  nombre: string;
  codigo_telefono?: string;
  moneda_defecto?: string;
}

export interface DepartamentoItem {
  id: string;
  pais_id: string;
  nombre: string;
  codigo?: string;
}

export interface CiudadItem {
  id: string;
  departamento_id: string;
  nombre: string;
}

export interface EstablecimientoPublico {
  id: string;
  negocio_id: string;
  nombre: string;
  slug: string;
  direccion: string;
  latitud: number | string;
  longitud: number | string;
  telefono: string;
  calificacion_promedio: number | string;
  cantidad_resenas: number;
  fotos_establecimiento?: Array<{
    id: string;
    url: string;
    descripcion?: string | null;
    es_portada?: boolean;
  }>;
  negocios?: {
    id: string;
    nombre: string;
    slug: string;
    url_logo?: string | null;
    moneda_defecto?: string;
  };
  ciudades?: {
    nombre: string;
    departamentos?: {
      nombre: string;
      paises?: { nombre: string };
    };
  };
}

export const geoApi = {
  paises() {
    return httpClient.get<PaisItem[]>(API_ENDPOINTS.geo.paises, {
      skipTenant: true,
    });
  },
  departamentos(paisId: string) {
    return httpClient.get<DepartamentoItem[]>(
      API_ENDPOINTS.geo.departamentos(paisId),
      { skipTenant: true },
    );
  },
  ciudades(deptoId: string) {
    return httpClient.get<CiudadItem[]>(API_ENDPOINTS.geo.ciudades(deptoId), {
      skipTenant: true,
    });
  },
  buscarEstablecimientos(params: {
    lat?: number;
    lng?: number;
    radio_km?: number;
    q?: string;
    ciudad_id?: string;
    limit?: number;
  }) {
    return httpClient.get<EstablecimientoCercano[]>(
      API_ENDPOINTS.geo.buscarEstablecimientos,
      { params, skipTenant: true },
    );
  },
  cercanos(params: {
    lat: number;
    lng: number;
    radio_metros?: number;
    limite?: number;
  }) {
    return httpClient.get<EstablecimientoCercano[]>(API_ENDPOINTS.geo.cercanos, {
      params,
      skipTenant: true,
    });
  },
  publicoPorSlug(slug: string) {
    return httpClient.get<EstablecimientoPublico>(
      API_ENDPOINTS.geo.publicoPorSlug(slug),
      { skipTenant: true },
    );
  },
};
