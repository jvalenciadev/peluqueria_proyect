import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { RedisService } from '../common/redis/redis.service';
import {
  CrearRolDto,
  ActualizarRolDto,
  AsignarPermisosRolDto,
  AsignarMiembroDto,
  ActualizarMiembroDto,
} from './dto/rbac.dto';

@Injectable()
export class RbacService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async listarPermisos() {
    // Catálogo global de permisos
    return this.prisma.permisos.findMany({
      orderBy: [{ modulo: 'asc' }, { codigo: 'asc' }],
    });
  }

  async listarRoles(negocioId: string) {
    return this.prisma.withRls((tx) =>
      tx.roles.findMany({
        where: {
          OR: [{ negocio_id: negocioId }, { negocio_id: null }],
        },
        include: {
          rol_permisos: {
            include: {
              permisos: { select: { id: true, codigo: true, modulo: true } },
            },
          },
        },
        orderBy: [{ es_sistema: 'desc' }, { nombre: 'asc' }],
      }),
    );
  }

  async crearRol(negocioId: string, dto: CrearRolDto) {
    return this.prisma.withRls(async (tx) => {
      const existe = await tx.roles.findFirst({
        where: {
          codigo: dto.codigo.toUpperCase(),
          OR: [{ negocio_id: negocioId }, { negocio_id: null }],
        },
        select: { id: true },
      });
      if (existe) {
        throw new ConflictException(`Ya existe un rol con código ${dto.codigo}`);
      }

      const rol = await tx.roles.create({
        data: {
          negocio_id: negocioId,
          codigo: dto.codigo.toUpperCase(),
          nombre: dto.nombre,
          descripcion: dto.descripcion,
          es_sistema: false,
        },
      });

      if (dto.permiso_ids && dto.permiso_ids.length > 0) {
        await tx.rol_permisos.createMany({
          data: dto.permiso_ids.map((permiso_id) => ({
            rol_id: rol.id,
            permiso_id,
          })),
          skipDuplicates: true,
        });
      }

      return tx.roles.findUnique({
        where: { id: rol.id },
        include: { rol_permisos: { include: { permisos: true } } },
      });
    });
  }

  async actualizarRol(negocioId: string, rolId: string, dto: ActualizarRolDto) {
    return this.prisma.withRls(async (tx) => {
      const encontrado = await tx.roles.findFirst({
        where: { id: rolId, negocio_id: negocioId },
      });
      if (!encontrado) {
        throw new NotFoundException('Rol no encontrado o es un rol de sistema inmutable');
      }
      if (encontrado.es_sistema) {
        throw new ForbiddenException('No se pueden modificar roles del sistema');
      }

      return tx.roles.update({
        where: { id: rolId },
        data: {
          ...(dto.nombre !== undefined ? { nombre: dto.nombre } : {}),
          ...(dto.descripcion !== undefined ? { descripcion: dto.descripcion } : {}),
          actualizado_en: new Date(),
        },
      });
    });
  }

  async obtenerPermisosRol(negocioId: string, rolId: string) {
    return this.prisma.withRls(async (tx) => {
      const rol = await tx.roles.findFirst({
        where: {
          id: rolId,
          OR: [{ negocio_id: negocioId }, { negocio_id: null }],
        },
        include: {
          rol_permisos: {
            include: { permisos: true },
          },
        },
      });
      if (!rol) throw new NotFoundException('Rol no encontrado');
      return rol.rol_permisos.map((rp) => rp.permisos);
    });
  }

  async actualizarPermisosRol(
    negocioId: string,
    rolId: string,
    dto: AsignarPermisosRolDto,
  ) {
    const rol = await this.prisma.withRls(async (tx) => {
      const encontrado = await tx.roles.findFirst({
        where: { id: rolId, negocio_id: negocioId },
      });
      if (!encontrado) {
        throw new NotFoundException('Rol no encontrado o es un rol de sistema inmutable');
      }
      if (encontrado.es_sistema) {
        throw new ForbiddenException('No se pueden modificar permisos de roles del sistema');
      }

      await tx.rol_permisos.deleteMany({ where: { rol_id: rolId } });
      if (dto.permiso_ids.length > 0) {
        await tx.rol_permisos.createMany({
          data: dto.permiso_ids.map((permiso_id) => ({
            rol_id: rolId,
            permiso_id,
          })),
          skipDuplicates: true,
        });
      }

      return tx.roles.findUnique({
        where: { id: rolId },
        include: { rol_permisos: { include: { permisos: true } } },
      });
    });

    if (rol) {
      await this.redis.del(`permisos:rol:${negocioId}:${rol.codigo}`);
    }
    return rol;
  }

  async listarMiembros(negocioId: string) {
    return this.prisma.withRls((tx) =>
      tx.miembros_negocio.findMany({
        where: { negocio_id: negocioId },
        include: {
          usuarios: {
            select: {
              id: true,
              correo: true,
              nombre_completo: true,
              telefono: true,
              esta_activo: true,
            },
          },
          roles: { select: { id: true, codigo: true, nombre: true } },
          establecimientos: { select: { id: true, nombre: true } },
        },
        orderBy: { creado_en: 'desc' },
      }),
    );
  }

  async asignarMiembro(negocioId: string, dto: AsignarMiembroDto) {
    return this.prisma.withRls(async (tx) => {
      const rol = await tx.roles.findFirst({
        where: {
          id: dto.rol_id,
          OR: [{ negocio_id: negocioId }, { negocio_id: null }],
        },
        select: { id: true },
      });
      if (!rol) throw new NotFoundException('Rol no encontrado');

      const existente = await tx.miembros_negocio.findFirst({
        where: {
          negocio_id: negocioId,
          usuario_id: dto.usuario_id,
          establecimiento_id: dto.establecimiento_id ?? null,
        },
        select: { id: true },
      });
      if (existente) {
        throw new ConflictException('El usuario ya es miembro con esa asignación');
      }

      return tx.miembros_negocio.create({
        data: {
          negocio_id: negocioId,
          usuario_id: dto.usuario_id,
          rol_id: dto.rol_id,
          establecimiento_id: dto.establecimiento_id ?? null,
        },
      });
    });
  }

  async actualizarMiembro(
    negocioId: string,
    miembroId: string,
    dto: ActualizarMiembroDto,
  ) {
    return this.prisma.withRls(async (tx) => {
      const miembro = await tx.miembros_negocio.findFirst({
        where: { id: miembroId, negocio_id: negocioId },
        select: { id: true },
      });
      if (!miembro) throw new NotFoundException('Miembro no encontrado');

      return tx.miembros_negocio.update({
        where: { id: miembroId },
        data: {
          ...(dto.rol_id !== undefined ? { rol_id: dto.rol_id } : {}),
          ...(dto.establecimiento_id !== undefined
            ? { establecimiento_id: dto.establecimiento_id }
            : {}),
          ...(dto.esta_activo !== undefined ? { esta_activo: dto.esta_activo } : {}),
          actualizado_en: new Date(),
        },
      });
    });
  }

  async eliminarMiembro(negocioId: string, miembroId: string): Promise<void> {
    await this.prisma.withRls(async (tx) => {
      const miembro = await tx.miembros_negocio.findFirst({
        where: { id: miembroId, negocio_id: negocioId },
        select: { id: true },
      });
      if (!miembro) throw new NotFoundException('Miembro no encontrado');

      await tx.miembros_negocio.delete({ where: { id: miembroId } });
    });
  }
}
