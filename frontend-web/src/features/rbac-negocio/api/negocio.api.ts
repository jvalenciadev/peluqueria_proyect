import { httpClient } from '@/core/infrastructure/http/axios-client';
import { API_ENDPOINTS } from '@/core/infrastructure/http/endpoints';

export interface NegocioActual {
  id: string;
  nombre: string;
  razon_social?: string | null;
  ruc_nit?: string | null;
  slug: string;
  descripcion?: string | null;
  correo?: string | null;
  telefono?: string | null;
  estado?: string;
}

export interface EstablecimientoTenant {
  id: string;
  negocio_id: string;
  nombre: string;
  slug: string;
  direccion: string;
  telefono?: string | null;
  esta_activo: boolean;
}

export interface RolItem {
  id: string;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
}

export interface PermisoItem {
  id: string;
  codigo: string;
  modulo?: string;
  descripcion?: string | null;
}

export interface MiembroNegocio {
  id: string;
  usuario_id: string;
  rol_id: string;
  establecimiento_id?: string | null;
  esta_activo: boolean;
  usuarios?: { nombre_completo: string; correo: string };
  roles?: { codigo: string; nombre: string };
}

export const negocioApi = {
  obtenerActual() {
    return httpClient.get<NegocioActual>(API_ENDPOINTS.negocios.actual);
  },
  actualizarActual(body: Partial<NegocioActual>) {
    return httpClient.patch<NegocioActual>(API_ENDPOINTS.negocios.actual, body);
  },
  listarEstablecimientos() {
    return httpClient.get<EstablecimientoTenant[]>(
      API_ENDPOINTS.establecimientos.base,
    );
  },
  crearEstablecimiento(body: {
    nombre: string;
    slug: string;
    direccion: string;
    ciudad_id: string;
    latitud: number;
    longitud: number;
    telefono?: string;
  }) {
    return httpClient.post<EstablecimientoTenant>(
      API_ENDPOINTS.establecimientos.base,
      body,
    );
  },
  listarFeriados(estId: string) {
    return httpClient.get<
      Array<{ id: string; fecha_feriado: string; nombre: string; esta_cerrado: boolean }>
    >(API_ENDPOINTS.establecimientos.feriados(estId));
  },
  crearFeriado(
    estId: string,
    body: { fecha_feriado: string; nombre: string; esta_cerrado: boolean },
  ) {
    return httpClient.post(API_ENDPOINTS.establecimientos.feriados(estId), body);
  },
  eliminarFeriado(feriadoId: string) {
    return httpClient.delete(API_ENDPOINTS.establecimientos.eliminarFeriado(feriadoId));
  },
  listarPermisos() {
    return httpClient.get<PermisoItem[]>(API_ENDPOINTS.rbac.permisos);
  },
  listarRoles() {
    return httpClient.get<RolItem[]>(API_ENDPOINTS.rbac.roles);
  },
  crearRol(body: { codigo: string; nombre: string; descripcion?: string }) {
    return httpClient.post<RolItem>(API_ENDPOINTS.rbac.roles, body);
  },
  actualizarPermisosRol(rolId: string, permiso_ids: string[]) {
    return httpClient.put(API_ENDPOINTS.rbac.rolPermisos(rolId), {
      permiso_ids,
    });
  },
  agregarMiembro(body: {
    usuario_id: string;
    rol_id: string;
    establecimiento_id?: string;
  }) {
    return httpClient.post(API_ENDPOINTS.rbac.miembros, body);
  },
  listarMiembros() {
    return httpClient.get<MiembroNegocio[]>(API_ENDPOINTS.rbac.miembros);
  },
  miSuscripcion() {
    return httpClient.get<Record<string, unknown>>(API_ENDPOINTS.suscripciones.actual);
  },
  planesPublicos() {
    return httpClient.get<
      Array<{
        id: string;
        codigo: string;
        nombre: string;
        precio_mensual: string | number;
        precio_anual?: string | number;
        max_establecimientos?: number;
        max_empleados?: number;
      }>
    >(API_ENDPOINTS.suscripciones.planes, { skipTenant: true });
  },
};
