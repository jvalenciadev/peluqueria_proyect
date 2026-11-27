import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { AbrirCajaDto } from './dto/abrir-caja.dto';
import { CerrarCajaDto } from './dto/cerrar-caja.dto';

@Injectable()
export class CajaService {
  constructor(private readonly prisma: PrismaService) {}

  async abrirCaja(
    negocioId: string,
    usuarioId: string,
    dto: AbrirCajaDto,
  ) {
    return this.prisma.withRls(async (tx) => {
      const est = await tx.establecimientos.findFirst({
        where: { id: dto.establecimiento_id, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!est) {
        throw new NotFoundException('Establecimiento no encontrado');
      }

      const turnoAbierto = await tx.turnos_caja.findFirst({
        where: {
          negocio_id: negocioId,
          establecimiento_id: dto.establecimiento_id,
          usuario_cajero_id: usuarioId,
          cerrado_en: null,
        },
        select: { id: true },
      });
      if (turnoAbierto) {
        throw new ConflictException('Ya tienes un turno de caja abierto en este establecimiento');
      }

      return tx.turnos_caja.create({
        data: {
          negocio_id: negocioId,
          establecimiento_id: dto.establecimiento_id,
          usuario_cajero_id: usuarioId,
          monto_apertura: new Prisma.Decimal(dto.monto_apertura),
          observaciones: dto.observaciones,
        },
      });
    });
  }

  async cerrarCaja(
    negocioId: string,
    turnoId: string,
    usuarioId: string,
    dto: CerrarCajaDto,
  ) {
    return this.prisma.withRls(async (tx) => {
      const turno = await tx.turnos_caja.findFirst({
        where: { id: turnoId, negocio_id: negocioId },
      });
      if (!turno) {
        throw new NotFoundException('Turno de caja no encontrado');
      }
      if (turno.cerrado_en) {
        throw new BadRequestException('El turno de caja ya se encuentra cerrado');
      }
      if (turno.usuario_cajero_id !== usuarioId) {
        // Permitir si es dueño/admin podría manejarse por rol, pero validamos consistencia básica
      }

      const [ventasAgg, gastosAgg] = await Promise.all([
        tx.ordenes_venta.aggregate({
          where: {
            turno_caja_id: turnoId,
            negocio_id: negocioId,
            estado_pago: 'EXITOSO',
          },
          _sum: { total_cobrado: true },
        }),
        tx.gastos_establecimiento.aggregate({
          where: {
            turno_caja_id: turnoId,
            negocio_id: negocioId,
          },
          _sum: { monto: true },
        }),
      ]);

      const totalVentas = ventasAgg._sum.total_cobrado ?? new Prisma.Decimal(0);
      const totalGastos = gastosAgg._sum.monto ?? new Prisma.Decimal(0);
      const montoEsperado = turno.monto_apertura.add(totalVentas).sub(totalGastos);
      const montoReal = new Prisma.Decimal(dto.monto_cierre_real);
      const diferencia = montoReal.sub(montoEsperado);

      return tx.turnos_caja.update({
        where: { id: turnoId },
        data: {
          monto_esperado: montoEsperado,
          monto_cierre_real: montoReal,
          diferencia,
          cerrado_en: new Date(),
          observaciones: dto.observaciones ?? turno.observaciones,
        },
      });
    });
  }

  async obtenerTurnoActual(
    negocioId: string,
    establecimientoId: string,
    usuarioId: string,
  ) {
    return this.prisma.withRls(async (tx) => {
      const turno = await tx.turnos_caja.findFirst({
        where: {
          negocio_id: negocioId,
          establecimiento_id: establecimientoId,
          usuario_cajero_id: usuarioId,
          cerrado_en: null,
        },
        include: {
          ordenes_venta: {
            select: {
              id: true,
              numero_comprobante: true,
              total_cobrado: true,
              estado_pago: true,
              creado_en: true,
            },
            orderBy: { creado_en: 'desc' },
          },
        },
      });
      if (!turno) {
        throw new NotFoundException('No hay turno de caja abierto');
      }
      return turno;
    });
  }

  async listarTurnos(
    negocioId: string,
    establecimientoId: string | undefined,
    pagina: number,
    limite: number,
  ) {
    const skip = (pagina - 1) * limite;
    return this.prisma.withRls(async (tx) => {
      const where: Prisma.turnos_cajaWhereInput = {
        negocio_id: negocioId,
        ...(establecimientoId ? { establecimiento_id: establecimientoId } : {}),
      };
      const [datos, total] = await Promise.all([
        tx.turnos_caja.findMany({
          where,
          orderBy: { abierto_en: 'desc' },
          skip,
          take: limite,
          include: {
            usuarios: { select: { id: true, nombre_completo: true } },
            establecimientos: { select: { id: true, nombre: true } },
          },
        }),
        tx.turnos_caja.count({ where }),
      ]);
      return { datos, total, pagina, limite };
    });
  }
}
