import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class ReportesService {
  constructor(private readonly prisma: PrismaService) {}

  async resumenIngresos(
    negocioId: string,
    establecimientoId?: string,
    desde?: string,
    hasta?: string,
  ) {
    const fechaDesde = desde ? new Date(desde) : new Date(Date.now() - 30 * 86_400_000);
    const fechaHasta = hasta ? new Date(hasta) : new Date();

    return this.prisma.withRls(async (tx) => {
      const where: Prisma.ordenes_ventaWhereInput = {
        negocio_id: negocioId,
        estado_pago: 'EXITOSO',
        creado_en: { gte: fechaDesde, lte: fechaHasta },
        ...(establecimientoId ? { establecimiento_id: establecimientoId } : {}),
      };

      const [totales, porEstablecimiento] = await Promise.all([
        tx.ordenes_venta.aggregate({
          where,
          _sum: {
            subtotal: true,
            descuento_total: true,
            total_cobrado: true,
            ganancia_bruta: true,
          },
          _count: { id: true },
        }),
        tx.ordenes_venta.groupBy({
          by: ['establecimiento_id'],
          where,
          _sum: { total_cobrado: true, ganancia_bruta: true },
          _count: { id: true },
        }),
      ]);

      return {
        periodo: { desde: fechaDesde, hasta: fechaHasta },
        cantidad_ordenes: totales._count.id,
        total_cobrado: totales._sum.total_cobrado ?? 0,
        ganancia_bruta: totales._sum.ganancia_bruta ?? 0,
        descuentos: totales._sum.descuento_total ?? 0,
        por_establecimiento: porEstablecimiento,
      };
    });
  }

  async ocupacionEmpleados(
    negocioId: string,
    establecimientoId?: string,
    desde?: string,
    hasta?: string,
  ) {
    const fechaDesde = desde ? new Date(desde) : new Date(Date.now() - 30 * 86_400_000);
    const fechaHasta = hasta ? new Date(hasta) : new Date();

    return this.prisma.withRls(async (tx) => {
      const tickets = await tx.tickets_cola.groupBy({
        by: ['empleado_id', 'estado'],
        where: {
          negocio_id: negocioId,
          creado_en: { gte: fechaDesde, lte: fechaHasta },
          ...(establecimientoId ? { establecimiento_id: establecimientoId } : {}),
        },
        _count: { id: true },
      });

      const empleados = await tx.empleados.findMany({
        where: { negocio_id: negocioId, eliminado_en: null },
        select: { id: true, nombre_publico: true },
      });
      const mapaEmp = new Map(empleados.map((e) => [e.id, e.nombre_publico]));

      return tickets.map((t) => ({
        empleado_id: t.empleado_id,
        empleado_nombre: mapaEmp.get(t.empleado_id) ?? 'Desconocido',
        estado: t.estado,
        cantidad: t._count.id,
      }));
    });
  }

  async productosStockBajo(negocioId: string, establecimientoId?: string) {
    return this.prisma.withRls(async (tx) => {
      const inventarios = await tx.inventario_establecimiento.findMany({
        where: {
          negocio_id: negocioId,
          ...(establecimientoId ? { establecimiento_id: establecimientoId } : {}),
        },
        include: {
          productos: { select: { id: true, nombre: true, sku: true } },
          establecimientos: { select: { id: true, nombre: true } },
        },
      });
      return inventarios.filter((i) => i.stock_actual <= i.stock_minimo);
    });
  }

  async dashboard(negocioId: string, establecimientoId?: string) {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    return this.prisma.withRls(async (tx) => {
      const filtroEstab = establecimientoId ? { establecimiento_id: establecimientoId } : {};
      const [ventasHoy, ticketsHoy, citasHoy, stockBajo] = await Promise.all([
        tx.ordenes_venta.aggregate({
          where: {
            negocio_id: negocioId,
            estado_pago: 'EXITOSO',
            creado_en: { gte: hoy },
            ...filtroEstab,
          },
          _sum: { total_cobrado: true },
          _count: { id: true },
        }),
        tx.tickets_cola.count({
          where: { negocio_id: negocioId, creado_en: { gte: hoy }, ...filtroEstab },
        }),
        tx.citas_programadas.count({
          where: { negocio_id: negocioId, inicio_programado: { gte: hoy }, ...filtroEstab },
        }),
        this.productosStockBajo(negocioId, establecimientoId),
      ]);

      return {
        ventas_hoy_cantidad: ventasHoy._count.id,
        ventas_hoy_total: ventasHoy._sum.total_cobrado ?? 0,
        tickets_hoy: ticketsHoy,
        citas_hoy: citasHoy,
        productos_stock_bajo: stockBajo.length,
      };
    });
  }

  async ventasPeriodo(
    negocioId: string,
    establecimientoId?: string,
    desde?: string,
    hasta?: string,
  ) {
    const fechaDesde = desde ? new Date(desde) : new Date(Date.now() - 30 * 86_400_000);
    const fechaHasta = hasta ? new Date(hasta) : new Date();

    return this.prisma.withRls((tx) =>
      tx.ordenes_venta.findMany({
        where: {
          negocio_id: negocioId,
          estado_pago: 'EXITOSO',
          creado_en: { gte: fechaDesde, lte: fechaHasta },
          ...(establecimientoId ? { establecimiento_id: establecimientoId } : {}),
        },
        select: {
          id: true,
          numero_comprobante: true,
          total_cobrado: true,
          ganancia_bruta: true,
          creado_en: true,
          establecimiento_id: true,
        },
        orderBy: { creado_en: 'desc' },
        take: 200,
      }),
    );
  }

  async duracionServicios(negocioId: string, establecimientoId?: string) {
    return this.prisma.withRls((tx) =>
      tx.estadisticas_duracion_servicio.findMany({
        where: {
          negocio_id: negocioId,
          ...(establecimientoId ? { establecimiento_id: establecimientoId } : {}),
        },
        include: {
          servicios: { select: { id: true, nombre: true } },
          empleados: { select: { id: true, nombre_publico: true } },
        },
        take: 100,
      }),
    );
  }

  async horasPico(negocioId: string, establecimientoId?: string) {
    const hace30d = new Date(Date.now() - 30 * 86_400_000);
    return this.prisma.withRls(async (tx) => {
      const tickets = await tx.tickets_cola.findMany({
        where: {
          negocio_id: negocioId,
          creado_en: { gte: hace30d },
          ...(establecimientoId ? { establecimiento_id: establecimientoId } : {}),
        },
        select: { creado_en: true },
      });

      const conteoPorHora = new Array<number>(24).fill(0);
      for (const t of tickets) {
        conteoPorHora[t.creado_en.getHours()] += 1;
      }
      return conteoPorHora.map((cantidad, hora) => ({ hora, cantidad }));
    });
  }

  async rentabilidadServicios(
    negocioId: string,
    establecimientoId?: string,
    desde?: string,
    hasta?: string,
  ) {
    const fechaDesde = desde ? new Date(desde) : new Date(Date.now() - 30 * 86_400_000);
    const fechaHasta = hasta ? new Date(hasta) : new Date();

    return this.prisma.withRls(async (tx) => {
      const items = await tx.detalle_ordenes_venta.groupBy({
        by: ['servicio_id'],
        where: {
          negocio_id: negocioId,
          tipo_item: 'SERVICIO',
          servicio_id: { not: null },
          ordenes_venta: {
            estado_pago: 'EXITOSO',
            creado_en: { gte: fechaDesde, lte: fechaHasta },
            ...(establecimientoId ? { establecimiento_id: establecimientoId } : {}),
          },
        },
        _sum: { subtotal_linea: true, cantidad: true },
        orderBy: { _sum: { subtotal_linea: 'desc' } },
      });

      const servicios = await tx.servicios.findMany({
        where: { negocio_id: negocioId },
        select: { id: true, nombre: true },
      });
      const mapa = new Map(servicios.map((s) => [s.id, s.nombre]));

      return items.map((i) => ({
        servicio_id: i.servicio_id,
        servicio_nombre: i.servicio_id ? (mapa.get(i.servicio_id) ?? 'Servicio') : 'Servicio',
        cantidad: i._sum.cantidad ?? 0,
        ingresos: i._sum.subtotal_linea ?? 0,
      }));
    });
  }

  async rendimientoBarberos(
    negocioId: string,
    establecimientoId?: string,
    desde?: string,
    hasta?: string,
  ) {
    const fechaDesde = desde ? new Date(desde) : new Date(Date.now() - 30 * 86_400_000);
    const fechaHasta = hasta ? new Date(hasta) : new Date();

    return this.prisma.withRls(async (tx) => {
      const whereTicket: Prisma.tickets_colaWhereInput = {
        negocio_id: negocioId,
        estado: 'COMPLETADO',
        fecha_cola: { gte: fechaDesde, lte: fechaHasta },
        ...(establecimientoId ? { establecimiento_id: establecimientoId } : {}),
      };

      const [ticketsPorEmpleado, ingresosPorEmpleado] = await Promise.all([
        tx.tickets_cola.groupBy({
          by: ['empleado_id'],
          where: whereTicket,
          _count: { id: true },
        }),
        tx.detalle_ordenes_venta.groupBy({
          by: ['empleado_id'],
          where: {
            negocio_id: negocioId,
            empleado_id: { not: null },
            ordenes_venta: {
              estado_pago: 'EXITOSO',
              creado_en: { gte: fechaDesde, lte: fechaHasta },
              ...(establecimientoId ? { establecimiento_id: establecimientoId } : {}),
            },
          },
          _sum: { subtotal_linea: true },
          _count: { id: true },
        }),
      ]);

      const empIds = [
        ...new Set([
          ...ticketsPorEmpleado.map((t) => t.empleado_id),
          ...ingresosPorEmpleado.map((i) => i.empleado_id).filter((id): id is string => Boolean(id)),
        ]),
      ];

      const empleados = await tx.empleados.findMany({
        where: { id: { in: empIds }, negocio_id: negocioId },
        select: { id: true, nombre_publico: true, url_foto: true },
      });

      const empMap = new Map(empleados.map((e) => [e.id, e]));
      const ticketMap = new Map(ticketsPorEmpleado.map((t) => [t.empleado_id, t._count.id]));
      const ingresosMap = new Map(
        ingresosPorEmpleado
          .filter((i): i is typeof i & { empleado_id: string } => Boolean(i.empleado_id))
          .map((i) => [i.empleado_id, { total: i._sum.subtotal_linea ?? 0, items: i._count.id }]),
      );

      return empIds.map((empId) => ({
        empleado: empMap.get(empId) ?? { id: empId, nombre_publico: 'Desconocido', url_foto: null },
        tickets_completados: ticketMap.get(empId) ?? 0,
        items_vendidos: ingresosMap.get(empId)?.items ?? 0,
        ingresos_generados: ingresosMap.get(empId)?.total ?? 0,
        periodo: { desde: fechaDesde, hasta: fechaHasta },
      }));
    });
  }
}
