import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { RedisService } from '../common/redis/redis.service';

@Injectable()
export class NotificacionesService {
  private readonly logger = new Logger(NotificacionesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async listarPorUsuario(
    usuarioId: string,
    negocioId: string,
    pagina: number,
    limite: number,
  ): Promise<{ datos: unknown[]; total: number }> {
    const skip = (pagina - 1) * limite;
    const [datos, total] = await this.prisma.withRls((tx) =>
      Promise.all([
        tx.notificaciones.findMany({
          where: { usuario_id: usuarioId, negocio_id: negocioId },
          orderBy: { creado_en: 'desc' },
          skip,
          take: limite,
        }),
        tx.notificaciones.count({ where: { usuario_id: usuarioId, negocio_id: negocioId } }),
      ]),
    );
    return { datos, total };
  }

  async marcarLeida(id: string, usuarioId: string, negocioId: string): Promise<void> {
    await this.prisma.withRls((tx) =>
      tx.notificaciones.updateMany({
        where: { id, usuario_id: usuarioId, negocio_id: negocioId, leido_en: null },
        data: { leido_en: new Date(), estado: 'LEIDO' },
      }),
    );
  }

  async marcarTodasLeidas(usuarioId: string, negocioId: string): Promise<void> {
    await this.prisma.withRls((tx) =>
      tx.notificaciones.updateMany({
        where: { usuario_id: usuarioId, negocio_id: negocioId, leido_en: null },
        data: { leido_en: new Date(), estado: 'LEIDO' },
      }),
    );
  }
}
