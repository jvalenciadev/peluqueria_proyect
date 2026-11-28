import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateEmpleadoDto } from './dto/create-empleado.dto';
import { UpdateEmpleadoDto } from './dto/update-empleado.dto';

@Injectable()
export class EmpleadosService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(negocioId: string, establecimientoId?: string) {
    return this.prisma.withRls((tx) =>
      tx.empleados.findMany({
        where: {
          negocio_id: negocioId,
          eliminado_en: null,
          ...(establecimientoId
            ? {
                empleado_establecimientos: {
                  some: {
                    establecimiento_id: establecimientoId,
                    esta_activo: true,
                  },
                },
              }
            : {}),
        },
        include: {
          empleado_establecimientos: {
            where: { esta_activo: true },
            include: {
              establecimientos: { select: { id: true, nombre: true, slug: true } },
            },
          },
        },
        orderBy: { nombre_publico: 'asc' },
      }),
    );
  }

  async obtenerPorId(negocioId: string, id: string) {
    return this.prisma.withRls(async (tx) => {
      const empleado = await tx.empleados.findFirst({
        where: { id, negocio_id: negocioId, eliminado_en: null },
        include: {
          empleado_establecimientos: {
            where: { esta_activo: true },
            include: {
              establecimientos: { select: { id: true, nombre: true, slug: true } },
            },
          },
          horarios_empleado: {
            where: { esta_activo: true },
            orderBy: [{ dia_semana: 'asc' }, { hora_inicio: 'asc' }],
          },
        },
      });
      if (!empleado) throw new NotFoundException('Empleado no encontrado');
      return empleado;
    });
  }

  async crear(negocioId: string, dto: CreateEmpleadoDto) {
    const { establecimiento_ids, fecha_contratacion, ...datos } = dto;

    return this.prisma.withRls(async (tx) => {
      if (establecimiento_ids?.length) {
        const count = await tx.establecimientos.count({
          where: {
            id: { in: establecimiento_ids },
            negocio_id: negocioId,
            eliminado_en: null,
          },
        });
        if (count !== establecimiento_ids.length) {
          throw new BadRequestException(
            'Uno o más establecimientos no pertenecen al negocio',
          );
        }
      }

      const empleado = await tx.empleados.create({
        data: {
          negocio_id: negocioId,
          ...datos,
          ...(fecha_contratacion
            ? { fecha_contratacion: new Date(fecha_contratacion) }
            : {}),
        },
      });

      if (establecimiento_ids?.length) {
        await tx.empleado_establecimientos.createMany({
          data: establecimiento_ids.map((establecimientoId) => ({
            negocio_id: negocioId,
            empleado_id: empleado.id,
            establecimiento_id: establecimientoId,
            esta_activo: true,
          })),
        });
      }

      return tx.empleados.findUnique({
        where: { id: empleado.id },
        include: {
          empleado_establecimientos: {
            include: { establecimientos: { select: { id: true, nombre: true } } },
          },
        },
      });
    });
  }

  async actualizar(negocioId: string, id: string, dto: UpdateEmpleadoDto) {
    const { establecimiento_ids, fecha_contratacion, ...datos } = dto;

    return this.prisma.withRls(async (tx) => {
      const actual = await tx.empleados.findFirst({
        where: { id, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!actual) throw new NotFoundException('Empleado no encontrado');

      if (establecimiento_ids) {
        const count = await tx.establecimientos.count({
          where: {
            id: { in: establecimiento_ids },
            negocio_id: negocioId,
            eliminado_en: null,
          },
        });
        if (count !== establecimiento_ids.length) {
          throw new BadRequestException(
            'Uno o más establecimientos no pertenecen al negocio',
          );
        }

        await tx.empleado_establecimientos.deleteMany({
          where: { empleado_id: id, negocio_id: negocioId },
        });
        if (establecimiento_ids.length > 0) {
          await tx.empleado_establecimientos.createMany({
            data: establecimiento_ids.map((establecimientoId) => ({
              negocio_id: negocioId,
              empleado_id: id,
              establecimiento_id: establecimientoId,
              esta_activo: true,
            })),
          });
        }
      }

      return tx.empleados.update({
        where: { id },
        data: {
          ...datos,
          ...(fecha_contratacion
            ? { fecha_contratacion: new Date(fecha_contratacion) }
            : {}),
          actualizado_en: new Date(),
        },
        include: {
          empleado_establecimientos: {
            include: { establecimientos: { select: { id: true, nombre: true } } },
          },
        },
      });
    });
  }

  async cambiarDisponibilidadCola(
    negocioId: string,
    id: string,
    disponible: boolean,
  ) {
    return this.prisma.withRls(async (tx) => {
      const actual = await tx.empleados.findFirst({
        where: { id, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!actual) throw new NotFoundException('Empleado no encontrado');

      return tx.empleados.update({
        where: { id },
        data: { disponible_para_cola: disponible, actualizado_en: new Date() },
        select: { id: true, nombre_publico: true, disponible_para_cola: true },
      });
    });
  }

  async listarSucursales(negocioId: string, empleadoId: string) {
    return this.prisma.withRls(async (tx) => {
      const emp = await tx.empleados.findFirst({
        where: { id: empleadoId, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!emp) throw new NotFoundException('Empleado no encontrado');

      return tx.empleado_establecimientos.findMany({
        where: { empleado_id: empleadoId, negocio_id: negocioId, esta_activo: true },
        include: {
          establecimientos: {
            select: { id: true, nombre: true, slug: true, esta_activo: true },
          },
        },
      });
    });
  }

  async asignarSucursal(negocioId: string, empleadoId: string, establecimientoId: string) {
    return this.prisma.withRls(async (tx) => {
      const [emp, est] = await Promise.all([
        tx.empleados.findFirst({
          where: { id: empleadoId, negocio_id: negocioId, eliminado_en: null },
          select: { id: true },
        }),
        tx.establecimientos.findFirst({
          where: { id: establecimientoId, negocio_id: negocioId, eliminado_en: null },
          select: { id: true },
        }),
      ]);
      if (!emp) throw new NotFoundException('Empleado no encontrado');
      if (!est) throw new NotFoundException('Establecimiento no encontrado');

      return tx.empleado_establecimientos.upsert({
        where: {
          empleado_id_establecimiento_id: {
            empleado_id: empleadoId,
            establecimiento_id: establecimientoId,
          },
        },
        update: { esta_activo: true, negocio_id: negocioId },
        create: {
          negocio_id: negocioId,
          empleado_id: empleadoId,
          establecimiento_id: establecimientoId,
          esta_activo: true,
        },
      });
    });
  }

  async removerSucursal(negocioId: string, empleadoId: string, establecimientoId: string): Promise<void> {
    await this.prisma.withRls(async (tx) => {
      const link = await tx.empleado_establecimientos.findFirst({
        where: { empleado_id: empleadoId, establecimiento_id: establecimientoId, negocio_id: negocioId },
        select: { empleado_id: true, establecimiento_id: true },
      });
      if (!link) throw new NotFoundException('Asignación no encontrada');

      await tx.empleado_establecimientos.update({
        where: {
          empleado_id_establecimiento_id: {
            empleado_id: empleadoId,
            establecimiento_id: establecimientoId,
          },
        },
        data: { esta_activo: false },
      });
    });
  }

  async eliminar(negocioId: string, id: string): Promise<void> {
    await this.prisma.withRls(async (tx) => {
      const actual = await tx.empleados.findFirst({
        where: { id, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!actual) throw new NotFoundException('Empleado no encontrado');

      await tx.empleados.update({
        where: { id },
        data: {
          estado_laboral: 'CESADO',
          disponible_para_cola: false,
          eliminado_en: new Date(),
          actualizado_en: new Date(),
        },
      });
    });
  }
}
