import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import {
  UpsertReglaComisionDto,
  LiquidarComisionesDto,
} from './dto/comisiones.dto';

@Injectable()
export class ComisionesService {
  constructor(private readonly prisma: PrismaService) {}

  async obtenerRegla(negocioId: string, empleadoId: string) {
    return this.prisma.withRls((tx) =>
      tx.reglas_comision_empleado.findFirst({
        where: { negocio_id: negocioId, empleado_id: empleadoId },
      }),
    );
  }

  async upsertRegla(
    negocioId: string,
    empleadoId: string,
    dto: UpsertReglaComisionDto,
  ) {
    return this.prisma.withRls(async (tx) => {
      const emp = await tx.empleados.findFirst({
        where: { id: empleadoId, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!emp) throw new NotFoundException('Empleado no encontrado');

      return tx.reglas_comision_empleado.upsert({
        where: { empleado_id: empleadoId },
        create: {
          negocio_id: negocioId,
          empleado_id: empleadoId,
          porcentaje_servicio: new Prisma.Decimal(dto.porcentaje_servicio),
          porcentaje_producto: new Prisma.Decimal(dto.porcentaje_producto),
        },
        update: {
          porcentaje_servicio: new Prisma.Decimal(dto.porcentaje_servicio),
          porcentaje_producto: new Prisma.Decimal(dto.porcentaje_producto),
          esta_activo: true,
        },
      });
    });
  }

  async listarComisiones(
    negocioId: string,
    empleadoId?: string,
    estaPagada?: boolean,
    pagina = 1,
    limite = 30,
  ) {
    const skip = (pagina - 1) * limite;
    return this.prisma.withRls(async (tx) => {
      const where: Prisma.comisiones_generadasWhereInput = {
        negocio_id: negocioId,
        ...(empleadoId ? { empleado_id: empleadoId } : {}),
        ...(estaPagada !== undefined ? { esta_pagada: estaPagada } : {}),
      };
      const [datos, total] = await Promise.all([
        tx.comisiones_generadas.findMany({
          where,
          orderBy: { creado_en: 'desc' },
          skip,
          take: limite,
          include: {
            empleados: { select: { id: true, nombre_publico: true } },
          },
        }),
        tx.comisiones_generadas.count({ where }),
      ]);
      return { datos, total, pagina, limite };
    });
  }

  async liquidarComisiones(negocioId: string, dto: LiquidarComisionesDto) {
    if (dto.comision_ids.length === 0) {
      throw new BadRequestException('Debes seleccionar al menos una comisión');
    }

    return this.prisma.withRls(async (tx) => {
      const comisiones = await tx.comisiones_generadas.findMany({
        where: {
          id: { in: dto.comision_ids },
          negocio_id: negocioId,
          empleado_id: dto.empleado_id,
          esta_pagada: false,
        },
      });

      if (comisiones.length === 0) {
        throw new BadRequestException('No hay comisiones pendientes válidas para liquidar');
      }

      const totalComisiones = comisiones.reduce(
        (acc, c) => acc.add(c.monto_comision),
        new Prisma.Decimal(0),
      );

      const liquidacion = await tx.liquidaciones_comision.create({
        data: {
          negocio_id: negocioId,
          establecimiento_id: dto.establecimiento_id,
          empleado_id: dto.empleado_id,
          periodo_inicio: new Date(dto.periodo_inicio),
          periodo_fin: new Date(dto.periodo_fin),
          total_comisiones: totalComisiones,
          monto_pagado: totalComisiones,
          tipo_pago: dto.tipo_pago,
          referencia_pago: dto.referencia_pago,
          observaciones: dto.observaciones,
        },
      });

      await tx.comisiones_generadas.updateMany({
        where: { id: { in: comisiones.map((c) => c.id) } },
        data: { esta_pagada: true, liquidacion_id: liquidacion.id },
      });

      return liquidacion;
    });
  }

  async listarLiquidaciones(negocioId: string, empleadoId?: string) {
    return this.prisma.withRls((tx) =>
      tx.liquidaciones_comision.findMany({
        where: {
          negocio_id: negocioId,
          ...(empleadoId ? { empleado_id: empleadoId } : {}),
        },
        orderBy: { pagado_en: 'desc' },
      }),
    );
  }
}
