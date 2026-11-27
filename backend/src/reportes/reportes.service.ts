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
}
