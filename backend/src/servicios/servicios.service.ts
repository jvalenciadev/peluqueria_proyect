import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateCategoriaServicioDto } from './dto/create-categoria-servicio.dto';
import { CreateServicioDto } from './dto/create-servicio.dto';
import { UpdateServicioDto } from './dto/update-servicio.dto';
import { UpsertServicioOverrideDto } from './dto/upsert-servicio-override.dto';

@Injectable()
export class ServiciosService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Categorías ──────────────────────────────────────────────────────────

  async listarCategorias(negocioId: string) {
    return this.prisma.withRls((tx) =>
      tx.categorias_servicio.findMany({
        where: { negocio_id: negocioId, eliminado_en: null },
        orderBy: [{ orden: 'asc' }, { nombre: 'asc' }],
      }),
    );
  }

  async crearCategoria(negocioId: string, dto: CreateCategoriaServicioDto) {
    return this.prisma.withRls((tx) =>
      tx.categorias_servicio.create({
        data: {
          negocio_id: negocioId,
          nombre: dto.nombre,
          descripcion: dto.descripcion,
          orden: dto.orden ?? 0,
          esta_activo: dto.esta_activo ?? true,
        },
      }),
    );
  }

  async eliminarCategoria(negocioId: string, id: string): Promise<void> {
    await this.prisma.withRls(async (tx) => {
      const cat = await tx.categorias_servicio.findFirst({
        where: { id, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!cat) throw new NotFoundException('Categoría no encontrada');

      await tx.categorias_servicio.update({
        where: { id },
        data: {
          esta_activo: false,
          eliminado_en: new Date(),
          actualizado_en: new Date(),
        },
      });
    });
  }

  // ─── Servicios ───────────────────────────────────────────────────────────

  async listarServicios(
    negocioId: string,
    categoriaId?: string,
    establecimientoId?: string,
  ) {
    return this.prisma.withRls(async (tx) => {
      const servicios = await tx.servicios.findMany({
        where: {
          negocio_id: negocioId,
          eliminado_en: null,
          ...(categoriaId ? { categoria_id: categoriaId } : {}),
        },
        include: {
          categorias_servicio: { select: { id: true, nombre: true } },
          ...(establecimientoId
            ? {
                servicios_establecimiento: {
                  where: { establecimiento_id: establecimientoId },
                },
              }
            : {}),
        },
        orderBy: { nombre: 'asc' },
      });

      return servicios;
    });
  }

  async crearServicio(negocioId: string, dto: CreateServicioDto) {
    return this.prisma.withRls(async (tx) => {
      const cat = await tx.categorias_servicio.findFirst({
        where: { id: dto.categoria_id, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!cat) throw new NotFoundException('Categoría de servicio no encontrada');

      return tx.servicios.create({
        data: {
          negocio_id: negocioId,
          categoria_id: dto.categoria_id,
          nombre: dto.nombre,
          descripcion: dto.descripcion,
          precio_base: dto.precio_base,
          duracion_base_min: dto.duracion_base_min,
          url_imagen: dto.url_imagen,
          esta_activo: dto.esta_activo ?? true,
        },
        include: { categorias_servicio: { select: { id: true, nombre: true } } },
      });
    });
  }

  async actualizarServicio(
    negocioId: string,
    id: string,
    dto: UpdateServicioDto,
  ) {
    return this.prisma.withRls(async (tx) => {
      const actual = await tx.servicios.findFirst({
        where: { id, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!actual) throw new NotFoundException('Servicio no encontrado');

      if (dto.categoria_id) {
        const cat = await tx.categorias_servicio.findFirst({
          where: {
            id: dto.categoria_id,
            negocio_id: negocioId,
            eliminado_en: null,
          },
          select: { id: true },
        });
        if (!cat) {
          throw new NotFoundException('Categoría de servicio no encontrada');
        }
      }

      return tx.servicios.update({
        where: { id },
        data: { ...dto, actualizado_en: new Date() },
        include: { categorias_servicio: { select: { id: true, nombre: true } } },
      });
    });
  }

  async eliminarServicio(negocioId: string, id: string): Promise<void> {
    await this.prisma.withRls(async (tx) => {
      const actual = await tx.servicios.findFirst({
        where: { id, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!actual) throw new NotFoundException('Servicio no encontrado');

      await tx.servicios.update({
        where: { id },
        data: {
          esta_activo: false,
          eliminado_en: new Date(),
          actualizado_en: new Date(),
        },
      });
    });
  }

  // ─── Overrides Sucursal / Empleado ───────────────────────────────────────

  async upsertOverrideEstablecimiento(
    negocioId: string,
    servicioId: string,
    establecimientoId: string,
    dto: UpsertServicioOverrideDto,
  ) {
    return this.prisma.withRls(async (tx) => {
      const [srv, est] = await Promise.all([
        tx.servicios.findFirst({
          where: { id: servicioId, negocio_id: negocioId, eliminado_en: null },
          select: { id: true },
        }),
        tx.establecimientos.findFirst({
          where: {
            id: establecimientoId,
            negocio_id: negocioId,
            eliminado_en: null,
          },
          select: { id: true },
        }),
      ]);
      if (!srv) throw new NotFoundException('Servicio no encontrado');
      if (!est) throw new NotFoundException('Establecimiento no encontrado');

      return tx.servicios_establecimiento.upsert({
        where: {
          establecimiento_id_servicio_id: {
            establecimiento_id: establecimientoId,
            servicio_id: servicioId,
          },
        },
        create: {
          negocio_id: negocioId,
          establecimiento_id: establecimientoId,
          servicio_id: servicioId,
          precio_personalizado: dto.precio_personalizado,
          duracion_personalizada_min: dto.duracion_personalizada_min,
          esta_activo: dto.esta_activo ?? true,
        },
        update: {
          precio_personalizado: dto.precio_personalizado,
          duracion_personalizada_min: dto.duracion_personalizada_min,
          esta_activo: dto.esta_activo ?? true,
          actualizado_en: new Date(),
        },
      });
    });
  }

  async upsertOverrideEmpleado(
    negocioId: string,
    servicioId: string,
    empleadoId: string,
    dto: UpsertServicioOverrideDto,
  ) {
    return this.prisma.withRls(async (tx) => {
      const [srv, emp] = await Promise.all([
        tx.servicios.findFirst({
          where: { id: servicioId, negocio_id: negocioId, eliminado_en: null },
          select: { id: true },
        }),
        tx.empleados.findFirst({
          where: { id: empleadoId, negocio_id: negocioId, eliminado_en: null },
          select: { id: true },
        }),
      ]);
      if (!srv) throw new NotFoundException('Servicio no encontrado');
      if (!emp) throw new NotFoundException('Empleado no encontrado');

      return tx.servicios_empleado.upsert({
        where: {
          empleado_id_servicio_id: {
            empleado_id: empleadoId,
            servicio_id: servicioId,
          },
        },
        create: {
          negocio_id: negocioId,
          empleado_id: empleadoId,
          servicio_id: servicioId,
          precio_personalizado: dto.precio_personalizado,
          duracion_personalizada_min: dto.duracion_personalizada_min,
          esta_activo: dto.esta_activo ?? true,
        },
        update: {
          precio_personalizado: dto.precio_personalizado,
          duracion_personalizada_min: dto.duracion_personalizada_min,
          esta_activo: dto.esta_activo ?? true,
          actualizado_en: new Date(),
        },
      });
    });
  }
}
