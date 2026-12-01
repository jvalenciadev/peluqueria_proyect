import { httpClient } from '@/core/infrastructure/http/axios-client';
import { API_ENDPOINTS } from '@/core/infrastructure/http/endpoints';
import { extractList, type PaginatedPayload } from '@/core/infrastructure/http/api-envelope';

export interface PublicacionSocial {
  id: string;
  establecimiento_id?: string;
  empleado_id?: string | null;
  tipo_media: 'IMAGEN' | 'VIDEO';
  url_media: string;
  url_miniatura?: string | null;
  descripcion: string | null;
  etiquetas?: string[];
  total_likes?: number;
  creado_en: string;
}

export interface CalificacionItem {
  id: string;
  puntuacion: number;
  comentario?: string | null;
  creado_en: string;
  clientes?: { usuarios?: { nombre_completo: string } };
}

export const socialApi = {
  async feed(params?: {
    cursor?: string;
    limite?: number;
  }): Promise<PublicacionSocial[]> {
    const res = await httpClient.get<
      PaginatedPayload<PublicacionSocial> | PublicacionSocial[]
    >(API_ENDPOINTS.social.feed, {
      params,
      skipTenant: true,
    });
    return extractList(res);
  },
  crearPublicacion(body: {
    establecimiento_id: string;
    empleado_id?: string;
    tipo_media: 'IMAGEN' | 'VIDEO';
    url_media: string;
    descripcion?: string;
    etiquetas?: string[];
  }) {
    return httpClient.post<PublicacionSocial>(
      API_ENDPOINTS.social.publicaciones,
      body,
    );
  },
  eliminarPublicacion(id: string) {
    return httpClient.delete(API_ENDPOINTS.social.publicacionById(id));
  },
  toggleLike(id: string) {
    return httpClient.post(API_ENDPOINTS.social.like(id), {});
  },
  comentarios(id: string) {
    return httpClient.get<Array<{ id: string; contenido: string; creado_en: string }>>(
      API_ENDPOINTS.social.comentarios(id),
      { skipTenant: true },
    );
  },
  comentar(id: string, contenido: string) {
    return httpClient.post(API_ENDPOINTS.social.comentarios(id), { contenido });
  },
  calificaciones(estId: string) {
    return httpClient.get<CalificacionItem[]>(
      API_ENDPOINTS.social.calificaciones(estId),
      { skipTenant: true },
    );
  },
  seguir(estId: string) {
    return httpClient.post(API_ENDPOINTS.social.seguir(estId), {}, { skipTenant: true });
  },
  seguidores(estId: string) {
    return httpClient.get<{ total: number } | unknown[]>(
      API_ENDPOINTS.social.seguidores(estId),
      { skipTenant: true },
    );
  },
};
