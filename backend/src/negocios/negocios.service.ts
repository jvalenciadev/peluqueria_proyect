import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { UpdateNegocioDto } from './dto/update-negocio.dto';

@Injectable()
export class NegociosService {
  constructor(private readonly prisma: PrismaService) {}

  async obtenerActual(negocioId: string) {
    return this.prisma.withRls(async (tx) => {
      const negocio = await tx.negocios.findFirst({
        where: { id: negocioId, eliminado_en: null },
        include: {
          suscripciones_negocio: {
            orderBy: { creado_en: 'desc' },
            take: 1,
            include: { planes_suscripcion: true },
          },
          _count: {
            select: {
              establecimientos: { where: { eliminado_en: null } },
              empleados: { where: { eliminado_en: null } },
            },
          },
        },
      });

      if (!negocio) {
        throw new NotFoundException('Negocio no encontrado');
      }

      return negocio;
    });
  }

  async actualizarActual(negocioId: string, dto: UpdateNegocioDto) {
    return this.prisma.withRls(async (tx) => {
      const existe = await tx.negocios.findFirst({
        where: { id: negocioId, eliminado_en: null },
        select: { id: true },
      });

      if (!existe) {
        throw new NotFoundException('Negocio no encontrado');
      }

      return tx.negocios.update({
        where: { id: negocioId },
        data: {
          ...dto,
          actualizado_en: new Date(),
        },
      });
    });
  }
}
