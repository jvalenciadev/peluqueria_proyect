import { httpClient } from '@/core/infrastructure/http/axios-client';
import { API_ENDPOINTS } from '@/core/infrastructure/http/endpoints';
import { extractList, type PaginatedPayload } from '@/core/infrastructure/http/api-envelope';
import type { TipoPagoCliente } from '@/core/domain/money';

export interface TurnoCajaItem {
  id: string;
  establecimiento_id: string;
  estado?: 'ABIERTO' | 'CERRADO';
  monto_apertura: string | number;
  monto_esperado?: string | number | null;
  monto_cierre_real?: string | number | null;
  abierto_en?: string;
  cerrado_en?: string | null;
}

export function isTurnoCajaAbierto(turno: TurnoCajaItem | null | undefined): boolean {
  if (!turno) return false;
  if (turno.estado) return turno.estado === 'ABIERTO';
  return turno.cerrado_en === null || turno.cerrado_en === undefined;
}

export interface OrdenVentaItem {
  id: string;
  numero_comprobante?: string | null;
  numero_orden?: string | null;
  estado: string;
  subtotal: string | number;
  descuento_total: string | number;
  total_cobrado: string | number;
  creado_en: string;
}

export interface GastoItem {
  id: string;
  categoria: string;
  monto: string | number;
  descripcion: string;
  fecha_gasto?: string;
  creado_en: string;
}

export const ventasCajaApi = {
  turnoActual(establecimiento_id: string) {
    return httpClient.get<TurnoCajaItem | null>(API_ENDPOINTS.caja.actual, {
      params: { establecimiento_id },
    });
  },
  abrirCaja(body: {
    establecimiento_id: string;
    monto_apertura: string;
    observaciones?: string;
  }) {
    return httpClient.post<TurnoCajaItem>(API_ENDPOINTS.caja.apertura, body);
  },
  cerrarCaja(
    turnoId: string,
    body: { monto_cierre_real: string; observaciones?: string },
  ) {
    return httpClient.patch(API_ENDPOINTS.caja.cierre(turnoId), body);
  },
  listarTurnos(establecimiento_id: string) {
    return httpClient.get<TurnoCajaItem[]>(API_ENDPOINTS.caja.turnos, {
      params: { establecimiento_id },
    });
  },
  async listarOrdenes(establecimiento_id: string): Promise<OrdenVentaItem[]> {
    const res = await httpClient.get<PaginatedPayload<OrdenVentaItem> | OrdenVentaItem[]>(
      API_ENDPOINTS.ventas.ordenes,
      { params: { establecimiento_id } },
    );
    return extractList(res);
  },
  crearOrden(body: {
    establecimiento_id: string;
    turno_caja_id: string;
    cliente_id?: string;
    ticket_id?: string;
    cupon_id?: string;
    items: Array<{
      tipo_item: 'SERVICIO' | 'PRODUCTO';
      servicio_id?: string;
      producto_id?: string;
      empleado_id?: string;
      cantidad: number;
      precio_unitario: number;
    }>;
  }) {
    return httpClient.post<OrdenVentaItem>(API_ENDPOINTS.ventas.ordenes, body);
  },
  registrarPago(
    ordenId: string,
    body: {
      tipo_pago: TipoPagoCliente;
      monto: number;
      moneda?: string;
      referencia_externa?: string;
    },
  ) {
    return httpClient.post(API_ENDPOINTS.ventas.pagos(ordenId), body);
  },
  anularOrden(ordenId: string) {
    return httpClient.post(API_ENDPOINTS.ventas.anular(ordenId), {});
  },
  listarGastos(establecimiento_id: string) {
    return httpClient.get<GastoItem[]>(API_ENDPOINTS.gastos.base, {
      params: { establecimiento_id },
    });
  },
  crearGasto(body: {
    establecimiento_id: string;
    categoria: string;
    monto: number;
    descripcion: string;
  }) {
    return httpClient.post<GastoItem>(API_ENDPOINTS.gastos.base, body);
  },
  eliminarGasto(id: string) {
    return httpClient.delete(API_ENDPOINTS.gastos.byId(id));
  },
};
