import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { CrearOrdenVentaDto, TipoItemVenta } from './dto/crear-orden-venta.dto';
import { RegistrarPagoOrdenDto } from './dto/pago-orden.dto';

@Injectable()
export class VentasService {
  constructor(private readonly prisma: PrismaService) {}

  async crearOrden(
    negocioId: string,
    usuarioId: string,
    dto: CrearOrdenVentaDto,
  ) {
    if (dto.items.length === 0) {
      throw new BadRequestException('La orden debe contener al menos un ítem');
    }

    return this.prisma.withRls(async (tx) => {
      const est = await tx.establecimientos.findFirst({
        where: { id: dto.establecimiento_id, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!est) {
        throw new NotFoundException('Establecimiento no encontrado');
      }

      if (dto.turno_caja_id) {
        const turno = await tx.turnos_caja.findFirst({
          where: {
            id: dto.turno_caja_id,
            negocio_id: negocioId,
            establecimiento_id: dto.establecimiento_id,
            cerrado_en: null,
          },
          select: { id: true },
        });
        if (!turno) {
          throw new BadRequestException('El turno de caja indicado no existe o está cerrado');
        }
      }

      let subtotal = new Prisma.Decimal(0);
      let gananciaBruta = new Prisma.Decimal(0);

      const detallesData: Prisma.detalle_ordenes_ventaCreateManyOrdenes_ventaInput[] = [];

      for (const item of dto.items) {
        const precioUnit = new Prisma.Decimal(item.precio_unitario);
        let costoUnit = new Prisma.Decimal(0);

        if (item.tipo_item === TipoItemVenta.SERVICIO) {
          if (!item.servicio_id) {
            throw new BadRequestException('servicio_id es requerido para ítems de tipo SERVICIO');
          }
          const srv = await tx.servicios.findFirst({
            where: { id: item.servicio_id, negocio_id: negocioId, eliminado_en: null },
            select: { id: true },
          });
          if (!srv) {
            throw new NotFoundException(`Servicio ${item.servicio_id} no encontrado`);
          }
        } else {
          if (!item.producto_id) {
            throw new BadRequestException('producto_id es requerido para ítems de tipo PRODUCTO');
          }
          const prod = await tx.productos.findFirst({
            where: { id: item.producto_id, negocio_id: negocioId, eliminado_en: null },
            select: { id: true, nombre: true, precio_costo: true, controla_stock: true },
          });
          if (!prod) {
            throw new NotFoundException(`Producto ${item.producto_id} no encontrado`);
          }
          costoUnit = prod.precio_costo;

          if (prod.controla_stock) {
            const inv = await tx.inventario_establecimiento.findUnique({
              where: {
                establecimiento_id_producto_id: {
                  establecimiento_id: dto.establecimiento_id,
                  producto_id: prod.id,
                },
              },
            });
            const stockActual = inv?.stock_actual ?? 0;
            if (!inv || stockActual < item.cantidad) {
              throw new BadRequestException(
                `Stock insuficiente para ${prod.nombre} (disponible: ${stockActual})`,
              );
            }
            const nuevoStock = stockActual - item.cantidad;
            await tx.inventario_establecimiento.update({
              where: { id: inv.id },
              data: { stock_actual: nuevoStock, actualizado_en: new Date() },
            });
            await tx.movimientos_inventario.create({
              data: {
                negocio_id: negocioId,
                establecimiento_id: dto.establecimiento_id,
                producto_id: prod.id,
                tipo_movimiento: 'SALIDA_VENTA',
                cantidad: -item.cantidad,
                stock_resultante: nuevoStock,
                usuario_id: usuarioId,
                notas: 'Salida por venta POS',
              },
            });
          }
        }

        const lineaSubtotal = precioUnit.mul(item.cantidad);
        const lineaGanancia = precioUnit.sub(costoUnit).mul(item.cantidad);

        subtotal = subtotal.add(lineaSubtotal);
        gananciaBruta = gananciaBruta.add(lineaGanancia);

        detallesData.push({
          negocio_id: negocioId,
          tipo_item: item.tipo_item,
          servicio_id: item.servicio_id ?? null,
          producto_id: item.producto_id ?? null,
          empleado_id: item.empleado_id ?? null,
          cantidad: item.cantidad,
          precio_unitario: precioUnit,
          costo_unitario: costoUnit,
          subtotal_linea: lineaSubtotal,
        });
      }

      const numeroComprobante =
        dto.numero_comprobante ??
        `VTA-${Date.now().toString().slice(-8)}-${Math.floor(100 + Math.random() * 900)}`;

      return tx.ordenes_venta.create({
        data: {
          negocio_id: negocioId,
          establecimiento_id: dto.establecimiento_id,
          turno_caja_id: dto.turno_caja_id ?? null,
          ticket_id: dto.ticket_id ?? null,
          cliente_id: dto.cliente_id ?? null,
          cupon_id: dto.cupon_id ?? null,
          numero_comprobante: numeroComprobante,
          subtotal,
          descuento_total: new Prisma.Decimal(0),
          impuesto_total: new Prisma.Decimal(0),
          total_cobrado: subtotal,
          ganancia_bruta: gananciaBruta,
          estado_pago: 'EXITOSO',
          detalle_ordenes_venta: {
            createMany: { data: detallesData },
          },
        },
        include: {
          detalle_ordenes_venta: true,
        },
      });
    });
  }

  async listarOrdenes(
    negocioId: string,
    establecimientoId: string | undefined,
    pagina: number,
    limite: number,
  ) {
    const skip = (pagina - 1) * limite;
    return this.prisma.withRls(async (tx) => {
      const where: Prisma.ordenes_ventaWhereInput = {
        negocio_id: negocioId,
        ...(establecimientoId ? { establecimiento_id: establecimientoId } : {}),
      };
      const [datos, total] = await Promise.all([
        tx.ordenes_venta.findMany({
          where,
          orderBy: { creado_en: 'desc' },
          skip,
          take: limite,
          include: {
            detalle_ordenes_venta: true,
            establecimientos: { select: { id: true, nombre: true } },
          },
        }),
        tx.ordenes_venta.count({ where }),
      ]);
      return { datos, total, pagina, limite };
    });
  }

  async obtenerOrden(negocioId: string, id: string) {
    return this.prisma.withRls(async (tx) => {
      const orden = await tx.ordenes_venta.findFirst({
        where: { id, negocio_id: negocioId },
        include: {
          detalle_ordenes_venta: {
            include: {
              servicios: { select: { id: true, nombre: true } },
              productos: { select: { id: true, nombre: true, sku: true } },
              empleados: { select: { id: true, usuarios: { select: { nombre_completo: true } } } },
            },
          },
          pagos_clientes: true,
        },
      });
      if (!orden) {
        throw new NotFoundException('Orden de venta no encontrada');
      }
      return orden;
    });
  }

  async registrarPagoOrden(
    negocioId: string,
    ordenId: string,
    dto: RegistrarPagoOrdenDto,
  ) {
    return this.prisma.withRls(async (tx) => {
      const orden = await tx.ordenes_venta.findFirst({
        where: { id: ordenId, negocio_id: negocioId },
        select: {
          id: true,
          establecimiento_id: true,
          cliente_id: true,
          total_cobrado: true,
        },
      });
      if (!orden) {
        throw new NotFoundException('Orden de venta no encontrada');
      }

      return tx.pagos_clientes.create({
        data: {
          negocio_id: negocioId,
          establecimiento_id: orden.establecimiento_id,
          orden_id: orden.id,
          cliente_id: orden.cliente_id,
          tipo_pago: dto.tipo_pago,
          monto: new Prisma.Decimal(dto.monto),
          moneda: dto.moneda ?? 'BOB',
          referencia_externa: dto.referencia_externa ?? null,
          estado_pago: 'EXITOSO',
        },
      });
    });
  }

  async listarPagosOrden(negocioId: string, ordenId: string) {
    return this.prisma.withRls(async (tx) => {
      const orden = await tx.ordenes_venta.findFirst({
        where: { id: ordenId, negocio_id: negocioId },
        select: { id: true },
      });
      if (!orden) {
        throw new NotFoundException('Orden de venta no encontrada');
      }

      return tx.pagos_clientes.findMany({
        where: { orden_id: ordenId, negocio_id: negocioId },
        orderBy: { pagado_en: 'desc' },
      });
    });
  }

  async anularOrden(negocioId: string, usuarioId: string, ordenId: string) {
    return this.prisma.withRls(async (tx) => {
      const orden = await tx.ordenes_venta.findFirst({
        where: { id: ordenId, negocio_id: negocioId },
        include: { detalle_ordenes_venta: true },
      });
      if (!orden) throw new NotFoundException('Orden de venta no encontrada');
      if (orden.estado_pago === 'REEMBOLSADO') {
        throw new BadRequestException('La orden ya fue anulada/reembolsada');
      }

      for (const item of orden.detalle_ordenes_venta) {
        if (item.tipo_item === 'PRODUCTO' && item.producto_id) {
          const prod = await tx.productos.findUnique({
            where: { id: item.producto_id },
            select: { controla_stock: true },
          });
          if (prod?.controla_stock) {
            const inv = await tx.inventario_establecimiento.findUnique({
              where: {
                establecimiento_id_producto_id: {
                  establecimiento_id: orden.establecimiento_id,
                  producto_id: item.producto_id,
                },
              },
            });
            if (inv) {
              const nuevoStock = inv.stock_actual + item.cantidad;
              await tx.inventario_establecimiento.update({
                where: { id: inv.id },
                data: { stock_actual: nuevoStock, actualizado_en: new Date() },
              });
              await tx.movimientos_inventario.create({
                data: {
                  negocio_id: negocioId,
                  establecimiento_id: orden.establecimiento_id,
                  producto_id: item.producto_id,
                  tipo_movimiento: 'DEVOLUCION',
                  cantidad: item.cantidad,
                  stock_resultante: nuevoStock,
                  usuario_id: usuarioId,
                  notas: `Anulación orden ${orden.numero_comprobante}`,
                },
              });
            }
          }
        }
      }

      await tx.pagos_clientes.updateMany({
        where: { orden_id: ordenId, negocio_id: negocioId },
        data: { estado_pago: 'REEMBOLSADO' },
      });

      return tx.ordenes_venta.update({
        where: { id: ordenId },
        data: { estado_pago: 'REEMBOLSADO' },
      });
    });
  }
}
