import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { CrearReglaFidelidadDto, EmitirCuponDto } from './dto/fidelidad.dto';

@Injectable()
export class FidelidadService {
  constructor(private readonly prisma: PrismaService) {}

  async listarReglas(negocioId: string) {
    return this.prisma.withRls((tx) =>
      tx.reglas_fidelidad.findMany({
        where: { OR: [{ negocio_id: negocioId }, { negocio_id: null }], esta_activo: true },
        orderBy: { creado_en: 'desc' },
      }),
    );
  }

  async crearRegla(negocioId: string, dto: CrearReglaFidelidadDto) {
    return this.prisma.withRls((tx) =>
      tx.reglas_fidelidad.create({
        data: {
          negocio_id: negocioId,
          nombre: dto.nombre,
          descripcion: dto.descripcion,
          servicios_requeridos: dto.servicios_requeridos,
          porcentaje_descuento: new Prisma.Decimal(dto.porcentaje_descuento),
          financiado_por: 'NEGOCIO',
          dias_vigencia: dto.dias_vigencia ?? 60,
          aplica_cualquier_estab: dto.aplica_cualquier_estab ?? true,
        },
      }),
    );
  }

  async emitirCupon(negocioId: string, dto: EmitirCuponDto) {
    const dias = dto.dias_vigencia ?? 30;
    const expiraEn = new Date(Date.now() + dias * 86_400_000);
    const codigo = `CUP-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    return this.prisma.withRls((tx) =>
      tx.cupones.create({
        data: {
          codigo,
          negocio_id: negocioId,
          cliente_id: dto.cliente_id,
          regla_id: dto.regla_id ?? null,
          financiado_por: 'NEGOCIO',
          porcentaje_descuento: new Prisma.Decimal(dto.porcentaje_descuento),
          estado: 'DISPONIBLE',
          expira_en: expiraEn,
        },
      }),
    );
  }

  async listarMisCupones(usuarioId: string) {
    const cliente = await this.prisma.clientes.findUnique({
      where: { usuario_id: usuarioId },
      select: { id: true },
    });
    if (!cliente) throw new NotFoundException('Perfil de cliente no encontrado');

    return this.prisma.cupones.findMany({
      where: { cliente_id: cliente.id },
      orderBy: { emitido_en: 'desc' },
    });
  }

  async validarCupon(negocioId: string, codigo: string) {
    const cupon = await this.prisma.cupones.findUnique({
      where: { codigo },
    });
    if (!cupon) throw new NotFoundException('Cupón no encontrado');
    if (cupon.negocio_id && cupon.negocio_id !== negocioId) {
      throw new BadRequestException('Este cupón no pertenece a este negocio');
    }
    if (cupon.estado !== 'DISPONIBLE') {
      throw new BadRequestException(`Cupón en estado ${cupon.estado}`);
    }
    if (cupon.expira_en < new Date()) {
      throw new BadRequestException('Cupón expirado');
    }
    return cupon;
  }

  async actualizarRegla(
    negocioId: string,
    reglaId: string,
    dto: Partial<CrearReglaFidelidadDto>,
  ) {
    return this.prisma.withRls(async (tx) => {
      const regla = await tx.reglas_fidelidad.findFirst({
        where: { id: reglaId, negocio_id: negocioId },
        select: { id: true },
      });
      if (!regla) throw new NotFoundException('Regla de fidelidad no encontrada');

      return tx.reglas_fidelidad.update({
        where: { id: reglaId },
        data: {
          ...(dto.nombre !== undefined ? { nombre: dto.nombre } : {}),
          ...(dto.descripcion !== undefined ? { descripcion: dto.descripcion } : {}),
          ...(dto.servicios_requeridos !== undefined
            ? { servicios_requeridos: dto.servicios_requeridos }
            : {}),
          ...(dto.porcentaje_descuento !== undefined
            ? { porcentaje_descuento: new Prisma.Decimal(dto.porcentaje_descuento) }
            : {}),
          ...(dto.dias_vigencia !== undefined ? { dias_vigencia: dto.dias_vigencia } : {}),
          ...(dto.aplica_cualquier_estab !== undefined
            ? { aplica_cualquier_estab: dto.aplica_cualquier_estab }
            : {}),
          actualizado_en: new Date(),
        },
      });
    });
  }

  async listarReembolsosPendientes() {
    return this.prisma.canjes_cupon.findMany({
      where: { requiere_reembolso_saas: true, reembolsado_saas: false },
      orderBy: { canjeado_en: 'asc' },
      include: {
        negocios: { select: { id: true, nombre: true } },
        cupones: { select: { id: true, codigo: true } },
      },
    });
  }

  async marcarReembolsoPagado(canjeId: string) {
    const canje = await this.prisma.canjes_cupon.findUnique({
      where: { id: canjeId },
      select: { id: true },
    });
    if (!canje) throw new NotFoundException('Canje de cupón no encontrado');

    return this.prisma.canjes_cupon.update({
      where: { id: canjeId },
      data: { reembolsado_saas: true },
    });
  }
}
