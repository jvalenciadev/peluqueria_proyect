import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { RedisService } from '../common/redis/redis.service';
import { BuscarEstablecimientosDto } from './dto/buscar-establecimientos.dto';

export interface EstablecimientoCercano {
  id: string;
  negocio_id: string;
  nombre: string;
  slug: string;
  direccion: string;
  ciudad_id: string;
  ciudad_nombre: string;
  latitud: number;
  longitud: number;
  telefono: string;
  calificacion_promedio: number;
  cantidad_resenas: number;
  distancia_metros: number | null;
}

@Injectable()
export class GeoService {
  private readonly ttlCatalogo: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly config: ConfigService,
  ) {
    this.ttlCatalogo = this.config.get<number>('redis.ttlCatalogo') ?? 3600;
  }

  async listarPaises() {
    const cacheKey = 'geo:paises';
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached) as unknown[];

    const paises = await this.prisma.paises.findMany({
      orderBy: { nombre: 'asc' },
    });

    await this.redis.set(cacheKey, JSON.stringify(paises), this.ttlCatalogo);
    return paises;
  }

  async listarDepartamentos(paisId: string) {
    const cacheKey = `geo:departamentos:${paisId}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached) as unknown[];

    const departamentos = await this.prisma.departamentos.findMany({
      where: { pais_id: paisId },
      orderBy: { nombre: 'asc' },
    });

    await this.redis.set(
      cacheKey,
      JSON.stringify(departamentos),
      this.ttlCatalogo,
    );
    return departamentos;
  }

  async listarCiudades(departamentoId: string) {
    const cacheKey = `geo:ciudades:${departamentoId}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached) as unknown[];

    const ciudades = await this.prisma.ciudades.findMany({
      where: { departamento_id: departamentoId },
      orderBy: { nombre: 'asc' },
    });

    await this.redis.set(cacheKey, JSON.stringify(ciudades), this.ttlCatalogo);
    return ciudades;
  }

  /**
   * Búsqueda pública de establecimientos activos usando PostGIS (ST_DWithin + ST_Distance)
   * cuando se proveen coordenadas lat/lng, o filtro por ciudad/texto.
   */
  async buscarEstablecimientos(
    dto: BuscarEstablecimientosDto,
  ): Promise<EstablecimientoCercano[]> {
    const limit = dto.limit ?? 20;
    const tieneCoords = dto.lat !== undefined && dto.lng !== undefined;
    const radioMetros = (dto.radio_km ?? 10) * 1000;
    const termino = dto.q?.trim() ? `%${dto.q.trim()}%` : null;

    if (tieneCoords) {
      const lat = dto.lat as number;
      const lng = dto.lng as number;

      return this.prisma.$queryRaw<EstablecimientoCercano[]>(Prisma.sql`
        SELECT
          e.id,
          e.negocio_id,
          e.nombre,
          e.slug,
          e.direccion,
          e.ciudad_id,
          c.nombre AS ciudad_nombre,
          e.latitud::float8 AS latitud,
          e.longitud::float8 AS longitud,
          e.telefono,
          e.calificacion_promedio::float8 AS calificacion_promedio,
          e.cantidad_resenas,
          ST_Distance(
            e.ubicacion,
            ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
          )::float8 AS distancia_metros
        FROM establecimientos e
        INNER JOIN negocios n ON n.id = e.negocio_id
        INNER JOIN ciudades c ON c.id = e.ciudad_id
        WHERE e.esta_activo = true
          AND e.eliminado_en IS NULL
          AND n.estado = 'ACTIVO'
          AND n.eliminado_en IS NULL
          AND ST_DWithin(
            e.ubicacion,
            ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
            ${radioMetros}
          )
          ${dto.ciudad_id ? Prisma.sql`AND e.ciudad_id = ${dto.ciudad_id}::uuid` : Prisma.empty}
          ${termino ? Prisma.sql`AND (e.nombre ILIKE ${termino} OR e.direccion ILIKE ${termino})` : Prisma.empty}
        ORDER BY distancia_metros ASC, e.calificacion_promedio DESC
        LIMIT ${limit}
      `);
    }

    return this.prisma.$queryRaw<EstablecimientoCercano[]>(Prisma.sql`
      SELECT
        e.id,
        e.negocio_id,
        e.nombre,
        e.slug,
        e.direccion,
        e.ciudad_id,
        c.nombre AS ciudad_nombre,
        e.latitud::float8 AS latitud,
        e.longitud::float8 AS longitud,
        e.telefono,
        e.calificacion_promedio::float8 AS calificacion_promedio,
        e.cantidad_resenas,
        NULL::float8 AS distancia_metros
      FROM establecimientos e
      INNER JOIN negocios n ON n.id = e.negocio_id
      INNER JOIN ciudades c ON c.id = e.ciudad_id
      WHERE e.esta_activo = true
        AND e.eliminado_en IS NULL
        AND n.estado = 'ACTIVO'
        AND n.eliminado_en IS NULL
        ${dto.ciudad_id ? Prisma.sql`AND e.ciudad_id = ${dto.ciudad_id}::uuid` : Prisma.empty}
        ${termino ? Prisma.sql`AND (e.nombre ILIKE ${termino} OR e.direccion ILIKE ${termino})` : Prisma.empty}
      ORDER BY e.calificacion_promedio DESC, e.cantidad_resenas DESC
      LIMIT ${limit}
    `);
  }

  async obtenerEstablecimientoPublicoPorSlug(slug: string) {
    const establecimiento = await this.prisma.establecimientos.findFirst({
      where: {
        slug,
        esta_activo: true,
        eliminado_en: null,
        negocios: { estado: 'ACTIVO', eliminado_en: null },
      },
      include: {
        ciudades: { include: { departamentos: { include: { paises: true } } } },
        fotos_establecimiento: { orderBy: { orden: 'asc' } },
        negocios: {
          select: {
            id: true,
            nombre: true,
            slug: true,
            url_logo: true,
            moneda_defecto: true,
          },
        },
      },
    });

    if (!establecimiento) {
      throw new NotFoundException(`Establecimiento '${slug}' no encontrado`);
    }

    return establecimiento;
  }
}
