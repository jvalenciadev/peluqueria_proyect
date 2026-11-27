import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class AuditoriaService {
  constructor(private readonly prisma: PrismaService) {}

  async registrar(params: {
    negocioId?: string | null;
    usuarioId?: string | null;
    accion: string;
    tablaAfectada: string;
    registroId?: string | null;
    datosAnteriores?: Prisma.InputJsonValue;
    datosNuevos?: Prisma.InputJsonValue;
    ipOrigen?: string | null;
  }): Promise<void> {
    await this.prisma.auditoria_logs.create({
      data: {
        negocio_id: params.negocioId ?? null,
        usuario_id: params.usuarioId ?? null,
        accion: params.accion,
        tabla_afectada: params.tablaAfectada,
        registro_id: params.registroId ?? null,
        datos_anteriores: params.datosAnteriores ?? Prisma.JsonNull,
        datos_nuevos: params.datosNuevos ?? Prisma.JsonNull,
        ip_origen: params.ipOrigen ?? null,
      },
    });
  }

  async listar(
    negocioId: string,
    tabla?: string,
    pagina = 1,
    limite = 30,
  ) {
    const skip = (pagina - 1) * limite;
    return this.prisma.withRls(async (tx) => {
      const where: Prisma.auditoria_logsWhereInput = {
        negocio_id: negocioId,
        ...(tabla ? { tabla_afectada: tabla } : {}),
      };
      const [datos, total] = await Promise.all([
        tx.auditoria_logs.findMany({
          where,
          orderBy: { creado_en: 'desc' },
          skip,
          take: limite,
        }),
        tx.auditoria_logs.count({ where }),
      ]);
      return { datos, total, pagina, limite };
    });
  }
}
