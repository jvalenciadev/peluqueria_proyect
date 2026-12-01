import { httpClient } from '@/core/infrastructure/http/axios-client';
import { API_ENDPOINTS } from '@/core/infrastructure/http/endpoints';
import type { EstadoTicket, TicketAction } from '@/core/domain/queue';

export interface TicketColaItem {
  id: string;
  numero_ticket: string;
  estado: EstadoTicket;
  posicion_cola: number | null;
  duracion_total_estimada_min?: number | null;
  eta_minutos?: number | null;
  precio_total?: string | number | null;
  nombre_invitado?: string | null;
  telefono_invitado?: string | null;
  empleado_id?: string | null;
  establecimiento_id?: string;
  creado_en?: string;
  llamado_en?: string | null;
  iniciado_en?: string | null;
  pausado_en?: string | null;
  segundos_pausados?: number;
  inicio_estimado_en?: string | null;
  fin_estimado_en?: string | null;
  empleados?: { id: string; nombre_publico: string } | null;
  clientes?: {
    id?: string;
    usuarios?: { nombre_completo: string; telefono?: string | null } | null;
  } | null;
}

export interface PantallaTurnosData {
  llamados_y_en_atencion: TicketColaItem[];
  en_espera: TicketColaItem[];
}

export const colasApi = {
  listarColaEstablecimiento(estId: string, empleadoId?: string) {
    return httpClient.get<TicketColaItem[]>(
      API_ENDPOINTS.colas.porEstablecimiento(estId),
      { params: empleadoId ? { empleado_id: empleadoId } : undefined },
    );
  },
  pantallaTurnos(estId: string) {
    return httpClient.get<PantallaTurnosData>(
      API_ENDPOINTS.colas.pantallaTurnos(estId),
      { skipTenant: true },
    );
  },
  obtenerTicket(ticketId: string) {
    return httpClient.get<TicketColaItem>(API_ENDPOINTS.colas.ticketById(ticketId));
  },
  obtenerPosicion(ticketId: string) {
    return httpClient.get<{
      posicion_cola: number | null;
      eta_minutos?: number | null;
      estado: EstadoTicket;
      personas_adelante?: number;
      iniciado_en?: string | null;
      pausado_en?: string | null;
      segundos_pausados?: number;
    }>(API_ENDPOINTS.colas.posicion(ticketId));
  },
  crearTicket(body: {
    establecimiento_id: string;
    empleado_id?: string;
    servicio_ids: string[];
    nombre_invitado?: string;
    telefono_invitado?: string;
    cliente_id?: string;
  }) {
    return httpClient.post<TicketColaItem>(API_ENDPOINTS.colas.tickets, body);
  },
  ejecutarAccion(ticketId: string, action: TicketAction, body?: Record<string, unknown>) {
    if (action === 'transferir') {
      return httpClient.post(API_ENDPOINTS.colas.accion(ticketId, action), body ?? {});
    }
    return httpClient.patch(API_ENDPOINTS.colas.accion(ticketId, action), body ?? {});
  },
  agregarServicio(ticketId: string, servicio_id: string) {
    return httpClient.post(API_ENDPOINTS.colas.serviciosTicket(ticketId), {
      servicio_id,
    });
  },
};
