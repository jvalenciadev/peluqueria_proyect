import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateEstablecimientoDto } from './dto/create-establecimiento.dto';
import { CreateFotoEstablecimientoDto } from './dto/create-foto-establecimiento.dto';
import { UpdateEstablecimientoDto } from './dto/update-establecimiento.dto';
import { CrearFeriadoDto } from './dto/crear-feriado.dto';

@Injectable()
export class EstablecimientosService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(negocioId: string) {
    return this.prisma.withRls((tx) =>
      tx.establecimientos.findMany({
        where: { negocio_id: negocioId, eliminado_en: null },
        include: {
          ciudades: { include: { departamentos: true } },
          fotos_establecimiento: { orderBy: { orden: 'asc' } },
        },
        orderBy: { creado_en: 'asc' },
      }),
    );
  }

  async obtenerPorId(negocioId: string, id: string) {
    return this.prisma.withRls(async (tx) => {
      const est = await tx.establecimientos.findFirst({
        where: { id, negocio_id: negocioId, eliminado_en: null },
        include: {
          ciudades: { include: { departamentos: { include: { paises: true } } } },
          fotos_establecimiento: { orderBy: { orden: 'asc' } },
        },
      });
      if (!est) {
        throw new NotFoundException('Establecimiento no encontrado');
      }
      return est;
    });
  }

  async crear(negocioId: string, dto: CreateEstablecimientoDto) {
    const slug =
      dto.slug ??
      dto.nombre
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

    return this.prisma.withRls(async (tx) => {
      const ciudad = await tx.ciudades.findUnique({
        where: { id: dto.ciudad_id },
        select: { id: true },
      });
      if (!ciudad) {
        throw new NotFoundException('Ciudad no encontrada');
      }

      const duplicado = await tx.establecimientos.findFirst({
        where: { negocio_id: negocioId, slug },
        select: { id: true },
      });
      if (duplicado) {
        throw new ConflictException(
          `Ya existe un establecimiento con slug '${slug}'`,
        );
      }

      // Inserción con columna PostGIS `ubicacion` (Unsupported en Prisma)
      const [creado] = await tx.$queryRaw<Array<{ id: string }>>(Prisma.sql`
        INSERT INTO establecimientos (
          negocio_id, nombre, slug, descripcion, direccion, ciudad_id,
          codigo_postal, ubicacion, latitud, longitud, zona_horaria,
          telefono, correo, permite_multiples_servicios,
          asignacion_automatica_activa, ventana_cancelacion_min
        ) VALUES (
          ${negocioId}::uuid,
          ${dto.nombre},
          ${slug},
          ${dto.descripcion ?? null},
          ${dto.direccion},
          ${dto.ciudad_id}::uuid,
          ${dto.codigo_postal ?? null},
          ST_SetSRID(ST_MakePoint(${dto.longitud}, ${dto.latitud}), 4326)::geography,
          ${dto.latitud}::decimal(9,6),
          ${dto.longitud}::decimal(9,6),
          ${dto.zona_horaria ?? 'America/La_Paz'},
          ${dto.telefono},
          ${dto.correo ?? null},
          ${dto.permite_multiples_servicios ?? true},
          ${dto.asignacion_automatica_activa ?? true},
          ${dto.ventana_cancelacion_min ?? 15}
        )
        RETURNING id
      `);

      return tx.establecimientos.findUnique({
        where: { id: creado.id },
        include: {
          ciudades: true,
          fotos_establecimiento: true,
        },
      });
    });
  }

  async actualizar(
    negocioId: string,
    id: string,
    dto: UpdateEstablecimientoDto,
  ) {
    return this.prisma.withRls(async (tx) => {
      const actual = await tx.establecimientos.findFirst({
        where: { id, negocio_id: negocioId, eliminado_en: null },
      });
      if (!actual) {
        throw new NotFoundException('Establecimiento no encontrado');
      }

      const { latitud, longitud, ...resto } = dto;
      const nuevaLat = latitud ?? Number(actual.latitud);
      const nuevaLng = longitud ?? Number(actual.longitud);

      await tx.establecimientos.update({
        where: { id },
        data: {
          ...resto,
          ...(latitud !== undefined ? { latitud } : {}),
          ...(longitud !== undefined ? { longitud } : {}),
          actualizado_en: new Date(),
        },
      });

      if (latitud !== undefined || longitud !== undefined) {
        await tx.$executeRaw(Prisma.sql`
          UPDATE establecimientos
          SET ubicacion = ST_SetSRID(ST_MakePoint(${nuevaLng}, ${nuevaLat}), 4326)::geography
          WHERE id = ${id}::uuid AND negocio_id = ${negocioId}::uuid
        `);
      }

      return tx.establecimientos.findUnique({
        where: { id },
        include: {
          ciudades: true,
          fotos_establecimiento: { orderBy: { orden: 'asc' } },
        },
      });
    });
  }

  async eliminar(negocioId: string, id: string): Promise<void> {
    await this.prisma.withRls(async (tx) => {
      const actual = await tx.establecimientos.findFirst({
        where: { id, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!actual) {
        throw new NotFoundException('Establecimiento no encontrado');
      }

      await tx.establecimientos.update({
        where: { id },
        data: {
          esta_activo: false,
          eliminado_en: new Date(),
          actualizado_en: new Date(),
        },
      });
    });
  }

  async agregarFoto(
    negocioId: string,
    establecimientoId: string,
    dto: CreateFotoEstablecimientoDto,
  ) {
    return this.prisma.withRls(async (tx) => {
      const est = await tx.establecimientos.findFirst({
        where: { id: establecimientoId, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!est) {
        throw new NotFoundException('Establecimiento no encontrado');
      }

      if (dto.es_portada) {
        await tx.fotos_establecimiento.updateMany({
          where: { establecimiento_id: establecimientoId, negocio_id: negocioId },
          data: { es_portada: false },
        });
      }

      return tx.fotos_establecimiento.create({
        data: {
          negocio_id: negocioId,
          establecimiento_id: establecimientoId,
          url: dto.url,
          descripcion: dto.descripcion,
          es_portada: dto.es_portada ?? false,
          orden: dto.orden ?? 0,
        },
      });
    });
  }

  async eliminarFoto(
    negocioId: string,
    establecimientoId: string,
    fotoId: string,
  ): Promise<void> {
    await this.prisma.withRls(async (tx) => {
      const foto = await tx.fotos_establecimiento.findFirst({
        where: {
          id: fotoId,
          establecimiento_id: establecimientoId,
          negocio_id: negocioId,
        },
        select: { id: true },
      });
      if (!foto) {
        throw new NotFoundException('Foto no encontrada');
      }

      await tx.fotos_establecimiento.delete({ where: { id: fotoId } });
    });
  }

  async obtenerHorarios(negocioId: string, establecimientoId: string) {
    return this.prisma.withRls(async (tx) => {
      const est = await tx.establecimientos.findFirst({
        where: { id: establecimientoId, negocio_id: negocioId, eliminado_en: null },
        select: { id: true, nombre: true, zona_horaria: true },
      });
      if (!est) throw new NotFoundException('Establecimiento no encontrado');

      const horarios = await tx.horarios_empleado.findMany({
        where: { establecimiento_id: establecimientoId, negocio_id: negocioId, esta_activo: true },
        orderBy: [{ dia_semana: 'asc' }, { hora_inicio: 'asc' }],
        include: {
          empleados: { select: { id: true, nombre_publico: true } },
        },
      });
      return { establecimiento: est, horarios };
    });
  }

  async listarFeriados(negocioId: string, establecimientoId: string) {
    return this.prisma.withRls((tx) =>
      tx.feriados_establecimiento.findMany({
        where: { negocio_id: negocioId, establecimiento_id: establecimientoId },
        orderBy: { fecha_feriado: 'asc' },
      }),
    );
  }

  async crearFeriado(
    negocioId: string,
    establecimientoId: string,
    dto: CrearFeriadoDto,
  ) {
    return this.prisma.withRls(async (tx) => {
      const est = await tx.establecimientos.findFirst({
        where: { id: establecimientoId, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!est) throw new NotFoundException('Establecimiento no encontrado');

      return tx.feriados_establecimiento.create({
        data: {
          negocio_id: negocioId,
          establecimiento_id: establecimientoId,
          fecha_feriado: new Date(dto.fecha_feriado),
          nombre: dto.nombre,
          esta_cerrado: dto.esta_cerrado ?? true,
        },
      });
    });
  }

  async eliminarFeriado(negocioId: string, feriadoId: string): Promise<void> {
    await this.prisma.withRls(async (tx) => {
      const fer = await tx.feriados_establecimiento.findFirst({
        where: { id: feriadoId, negocio_id: negocioId },
        select: { id: true },
      });
      if (!fer) throw new NotFoundException('Feriado no encontrado');
      await tx.feriados_establecimiento.delete({ where: { id: feriadoId } });
    });
  }
}
