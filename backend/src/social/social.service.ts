import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import {
  CrearPublicacionDto,
  CrearComentarioDto,
  CrearCalificacionDto,
} from './dto/social.dto';

@Injectable()
export class SocialService {
  constructor(private readonly prisma: PrismaService) {}

  async feedPublico(establecimientoId?: string, pagina = 1, limite = 20) {
    const skip = (pagina - 1) * limite;
    const where = {
      estado_moderacion: 'APROBADO' as const,
      eliminado_en: null,
      ...(establecimientoId ? { establecimiento_id: establecimientoId } : {}),
    };
    const [datos, total] = await Promise.all([
      this.prisma.publicaciones.findMany({
        where,
        orderBy: { creado_en: 'desc' },
        skip,
        take: limite,
        include: {
          establecimientos: { select: { id: true, nombre: true } },
          empleados: { select: { id: true, nombre_publico: true, url_foto: true } },
        },
      }),
      this.prisma.publicaciones.count({ where }),
    ]);
    return { datos, total, pagina, limite };
  }

  async crearPublicacion(negocioId: string, dto: CrearPublicacionDto) {
    return this.prisma.withRls(async (tx) => {
      const est = await tx.establecimientos.findFirst({
        where: { id: dto.establecimiento_id, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!est) throw new NotFoundException('Establecimiento no encontrado');

      return tx.publicaciones.create({
        data: {
          negocio_id: negocioId,
          establecimiento_id: dto.establecimiento_id,
          empleado_id: dto.empleado_id ?? null,
          tipo_media: dto.tipo_media,
          url_media: dto.url_media,
          url_miniatura: dto.url_miniatura ?? null,
          descripcion: dto.descripcion ?? null,
          etiquetas: dto.etiquetas ?? [],
        },
      });
    });
  }

  async toggleLike(publicacionId: string, usuarioId: string) {
    const pub = await this.prisma.publicaciones.findUnique({
      where: { id: publicacionId },
      select: { id: true },
    });
    if (!pub) throw new NotFoundException('Publicación no encontrada');

    const existente = await this.prisma.reacciones_publicacion.findFirst({
      where: { publicacion_id: publicacionId, usuario_id: usuarioId },
    });

    if (existente) {
      await this.prisma.$transaction([
        this.prisma.reacciones_publicacion.delete({
          where: {
            publicacion_id_usuario_id: {
              publicacion_id: publicacionId,
              usuario_id: usuarioId,
            },
          },
        }),
        this.prisma.publicaciones.update({
          where: { id: publicacionId },
          data: { conteo_likes: { decrement: 1 } },
        }),
      ]);
      return { liked: false };
    }

    await this.prisma.$transaction([
      this.prisma.reacciones_publicacion.create({
        data: { publicacion_id: publicacionId, usuario_id: usuarioId },
      }),
      this.prisma.publicaciones.update({
        where: { id: publicacionId },
        data: { conteo_likes: { increment: 1 } },
      }),
    ]);
    return { liked: true };
  }

  async comentar(
    publicacionId: string,
    usuarioId: string,
    dto: CrearComentarioDto,
  ) {
    const pub = await this.prisma.publicaciones.findUnique({
      where: { id: publicacionId },
      select: { id: true },
    });
    if (!pub) throw new NotFoundException('Publicación no encontrada');

    const [comentario] = await this.prisma.$transaction([
      this.prisma.comentarios_publicacion.create({
        data: {
          publicacion_id: publicacionId,
          usuario_id: usuarioId,
          contenido: dto.contenido,
        },
      }),
      this.prisma.publicaciones.update({
        where: { id: publicacionId },
        data: { conteo_comentarios: { increment: 1 } },
      }),
    ]);

    return comentario;
  }

  async crearCalificacion(usuarioId: string, dto: CrearCalificacionDto) {
    const cliente = await this.prisma.clientes.findUnique({
      where: { usuario_id: usuarioId },
      select: { id: true },
    });
    if (!cliente) throw new NotFoundException('Perfil de cliente no encontrado');

    const ticket = await this.prisma.tickets_cola.findUnique({
      where: { id: dto.ticket_id },
      select: {
        id: true,
        negocio_id: true,
        establecimiento_id: true,
        empleado_id: true,
      },
    });
    if (!ticket) throw new NotFoundException('Ticket no encontrado');

    const yaCalificado = await this.prisma.calificaciones.findUnique({
      where: { ticket_id: dto.ticket_id },
      select: { id: true },
    });
    if (yaCalificado) {
      throw new ConflictException('Este ticket ya fue calificado');
    }

    return this.prisma.calificaciones.create({
      data: {
        negocio_id: ticket.negocio_id,
        establecimiento_id: ticket.establecimiento_id,
        ticket_id: ticket.id,
        cliente_id: cliente.id,
        empleado_id: ticket.empleado_id,
        puntuacion: dto.puntuacion,
        comentario: dto.comentario ?? null,
      },
    });
  }

  async listarCalificacionesEstablecimiento(establecimientoId: string) {
    return this.prisma.calificaciones.findMany({
      where: { establecimiento_id: establecimientoId, estado_moderacion: 'APROBADO' },
      orderBy: { creado_en: 'desc' },
      take: 50,
      include: {
        empleados: { select: { id: true, nombre_publico: true } },
      },
    });
  }

  async eliminarPublicacion(negocioId: string, publicacionId: string): Promise<void> {
    await this.prisma.withRls(async (tx) => {
      const pub = await tx.publicaciones.findFirst({
        where: { id: publicacionId, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!pub) {
        throw new NotFoundException('Publicación no encontrada');
      }
      await tx.publicaciones.update({
        where: { id: publicacionId },
        data: { eliminado_en: new Date(), actualizado_en: new Date() },
      });
    });
  }

  async listarComentarios(publicacionId: string, pagina = 1, limite = 20) {
    const skip = (pagina - 1) * limite;
    const where = { publicacion_id: publicacionId, eliminado_en: null, estado_moderacion: 'APROBADO' as const };
    const [datos, total] = await Promise.all([
      this.prisma.comentarios_publicacion.findMany({
        where,
        orderBy: { creado_en: 'asc' },
        skip,
        take: limite,
        include: {
          usuarios: { select: { id: true, nombre_completo: true, url_avatar: true } },
        },
      }),
      this.prisma.comentarios_publicacion.count({ where }),
    ]);
    return { datos, total, pagina, limite };
  }

  async eliminarComentario(comentarioId: string, usuarioId: string): Promise<void> {
    const com = await this.prisma.comentarios_publicacion.findFirst({
      where: { id: comentarioId, usuario_id: usuarioId, eliminado_en: null },
      select: { id: true, publicacion_id: true },
    });
    if (!com) throw new NotFoundException('Comentario no encontrado');

    await this.prisma.$transaction([
      this.prisma.comentarios_publicacion.update({
        where: { id: comentarioId },
        data: { eliminado_en: new Date(), actualizado_en: new Date() },
      }),
      this.prisma.publicaciones.update({
        where: { id: com.publicacion_id },
        data: { conteo_comentarios: { decrement: 1 } },
      }),
    ]);
  }

  async toggleSeguirEstablecimiento(usuarioId: string, establecimientoId: string) {
    const cliente = await this.prisma.clientes.findUnique({
      where: { usuario_id: usuarioId },
      select: { id: true },
    });
    if (!cliente) throw new NotFoundException('Perfil de cliente no encontrado');

    const existente = await this.prisma.seguidores_establecimiento.findFirst({
      where: { cliente_id: cliente.id, establecimiento_id: establecimientoId },
      select: { id: true },
    });

    if (existente) {
      await this.prisma.seguidores_establecimiento.delete({ where: { id: existente.id } });
      return { siguiendo: false };
    }

    await this.prisma.seguidores_establecimiento.create({
      data: { cliente_id: cliente.id, establecimiento_id: establecimientoId },
    });
    return { siguiendo: true };
  }

  async listarSeguidoresEstablecimiento(establecimientoId: string) {
    const [total, datos] = await Promise.all([
      this.prisma.seguidores_establecimiento.count({
        where: { establecimiento_id: establecimientoId },
      }),
      this.prisma.seguidores_establecimiento.findMany({
        where: { establecimiento_id: establecimientoId },
        take: 50,
        orderBy: { creado_en: 'desc' },
        include: {
          clientes: {
            select: {
              id: true,
              usuarios: { select: { nombre_completo: true, url_avatar: true } },
            },
          },
        },
      }),
    ]);
    return { total, datos };
  }
}
