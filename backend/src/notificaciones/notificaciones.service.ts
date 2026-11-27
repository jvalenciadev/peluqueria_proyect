import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { RedisService } from '../common/redis/redis.service';
import { DifusionDto } from './dto/difusion.dto';

@Injectable()
export class NotificacionesService {
  private readonly logger = new Logger(NotificacionesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async listarPorUsuario(
    usuarioId: string,
    negocioId: string | undefined,
    pagina: number,
    limite: number,
  ): Promise<{ datos: unknown[]; total: number }> {
    const skip = (pagina - 1) * limite;
    const where = {
      usuario_id: usuarioId,
      ...(negocioId ? { negocio_id: negocioId } : {}),
    };
    const [datos, total] = await Promise.all([
      this.prisma.notificaciones.findMany({
        where,
        orderBy: { creado_en: 'desc' },
        skip,
        take: limite,
      }),
      this.prisma.notificaciones.count({ where }),
    ]);
    return { datos, total };
  }

  async marcarLeida(id: string, usuarioId: string, negocioId?: string): Promise<void> {
    await this.prisma.notificaciones.updateMany({
      where: {
        id,
        usuario_id: usuarioId,
        ...(negocioId ? { negocio_id: negocioId } : {}),
        leido_en: null,
      },
      data: { leido_en: new Date(), estado: 'LEIDO' },
    });
  }

  async marcarTodasLeidas(usuarioId: string, negocioId?: string): Promise<void> {
    await this.prisma.notificaciones.updateMany({
      where: {
        usuario_id: usuarioId,
        ...(negocioId ? { negocio_id: negocioId } : {}),
        leido_en: null,
      },
      data: { leido_en: new Date(), estado: 'LEIDO' },
    });
  }

  async difusion(negocioId: string, dto: DifusionDto) {
    let destinatarioIds = dto.usuario_ids;

    if (!destinatarioIds || destinatarioIds.length === 0) {
      const miembros = await this.prisma.miembros_negocio.findMany({
        where: { negocio_id: negocioId, esta_activo: true },
        select: { usuario_id: true },
      });
      destinatarioIds = miembros.map((m) => m.usuario_id);
    }

    if (destinatarioIds.length === 0) {
      return { enviadas: 0 };
    }

    const canal = dto.canal ?? 'EN_APP';
    const usuarios = await this.prisma.usuarios.findMany({
      where: { id: { in: destinatarioIds }, esta_activo: true },
      select: { id: true, correo: true },
    });

    if (usuarios.length === 0) {
      return { enviadas: 0 };
    }

    await this.prisma.notificaciones.createMany({
      data: usuarios.map((u) => ({
        negocio_id: negocioId,
        usuario_id: u.id,
        tipo_evento: 'NUEVA_PUBLICACION',
        canal,
        destinatario: canal === 'CORREO' ? u.correo : u.id,
        titulo: dto.titulo,
        cuerpo: dto.mensaje,
        estado: canal === 'EN_APP' ? 'ENVIADO' : 'PENDIENTE',
        enviado_en: canal === 'EN_APP' ? new Date() : null,
      })),
    });

    if (canal === 'EN_APP') {
      await Promise.all(
        usuarios.map((u) =>
          this.redis
            .publish(
              `usuario:${u.id}:notificaciones`,
              JSON.stringify({
                evento: 'DIFUSION',
                titulo: dto.titulo,
                mensaje: dto.mensaje,
              }),
            )
            .catch((err) =>
              this.logger.warn(`No se pudo publicar WS a ${u.id}: ${err}`),
            ),
        ),
      );
    }

    return { enviadas: usuarios.length };
  }
}
