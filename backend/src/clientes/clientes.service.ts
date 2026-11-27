import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import {
  ActualizarPerfilClienteDto,
  AgregarFavoritoDto,
} from './dto/clientes.dto';

@Injectable()
export class ClientesService {
  constructor(private readonly prisma: PrismaService) {}

  async obtenerPerfilPorUsuario(usuarioId: string) {
    const cliente = await this.prisma.clientes.findUnique({
      where: { usuario_id: usuarioId },
      include: {
        usuarios: {
          select: { id: true, correo: true, nombre_completo: true, telefono: true },
        },
        ciudades: { select: { id: true, nombre: true } },
      },
    });
    if (!cliente) throw new NotFoundException('Perfil de cliente no encontrado');
    return cliente;
  }

  async actualizarPerfil(usuarioId: string, dto: ActualizarPerfilClienteDto) {
    const cliente = await this.prisma.clientes.findUnique({
      where: { usuario_id: usuarioId },
      select: { id: true },
    });
    if (!cliente) throw new NotFoundException('Perfil de cliente no encontrado');

    return this.prisma.clientes.update({
      where: { id: cliente.id },
      data: {
        ...(dto.idioma_preferido !== undefined
          ? { idioma_preferido: dto.idioma_preferido }
          : {}),
        ...(dto.ciudad_defecto_id !== undefined
          ? { ciudad_defecto_id: dto.ciudad_defecto_id }
          : {}),
        actualizado_en: new Date(),
      },
    });
  }

  async listarFavoritos(usuarioId: string) {
    const cliente = await this.prisma.clientes.findUnique({
      where: { usuario_id: usuarioId },
      select: { id: true },
    });
    if (!cliente) throw new NotFoundException('Perfil de cliente no encontrado');

    return this.prisma.clientes_favoritos.findMany({
      where: { cliente_id: cliente.id },
      include: {
        establecimientos: { select: { id: true, nombre: true, direccion: true } },
        empleados: { select: { id: true, nombre_publico: true, url_foto: true } },
      },
      orderBy: { creado_en: 'desc' },
    });
  }

  async agregarFavorito(usuarioId: string, dto: AgregarFavoritoDto) {
    if (!dto.establecimiento_id && !dto.empleado_id) {
      throw new BadRequestException(
        'Debes indicar establecimiento_id o empleado_id',
      );
    }

    const cliente = await this.prisma.clientes.findUnique({
      where: { usuario_id: usuarioId },
      select: { id: true },
    });
    if (!cliente) throw new NotFoundException('Perfil de cliente no encontrado');

    const existente = await this.prisma.clientes_favoritos.findFirst({
      where: {
        cliente_id: cliente.id,
        establecimiento_id: dto.establecimiento_id ?? null,
        empleado_id: dto.empleado_id ?? null,
      },
    });
    if (existente) return existente;

    return this.prisma.clientes_favoritos.create({
      data: {
        cliente_id: cliente.id,
        establecimiento_id: dto.establecimiento_id ?? null,
        empleado_id: dto.empleado_id ?? null,
      },
    });
  }

  async eliminarFavorito(usuarioId: string, favoritoId: string) {
    const cliente = await this.prisma.clientes.findUnique({
      where: { usuario_id: usuarioId },
      select: { id: true },
    });
    if (!cliente) throw new NotFoundException('Perfil de cliente no encontrado');

    await this.prisma.clientes_favoritos.deleteMany({
      where: { id: favoritoId, cliente_id: cliente.id },
    });
  }

  async listarClientesNegocio(negocioId: string, pagina: number, limite: number) {
    const skip = (pagina - 1) * limite;
    return this.prisma.withRls(async (tx) => {
      const ordenes = await tx.ordenes_venta.findMany({
        where: { negocio_id: negocioId, cliente_id: { not: null } },
        select: { cliente_id: true },
        distinct: ['cliente_id'],
      });
      const ids = ordenes
        .map((o) => o.cliente_id)
        .filter((id): id is string => id !== null);

      const [datos, total] = await Promise.all([
        tx.clientes.findMany({
          where: { id: { in: ids } },
          skip,
          take: limite,
          include: {
            usuarios: {
              select: { id: true, nombre_completo: true, correo: true, telefono: true },
            },
          },
        }),
        Promise.resolve(ids.length),
      ]);
      return { datos, total, pagina, limite };
    });
  }
}
