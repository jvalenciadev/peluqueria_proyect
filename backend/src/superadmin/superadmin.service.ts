import { Injectable, NotFoundException } from '@nestjs/common';
import { estado_negocio, estado_suscripcion } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import {
  CrearPaisDto,
  ActualizarPaisDto,
  CrearDepartamentoDto,
  ActualizarDepartamentoDto,
  CrearCiudadDto,
  ActualizarCiudadDto,
} from './dto/geo-superadmin.dto';

@Injectable()
export class SuperadminService {
  constructor(private readonly prisma: PrismaService) {}

  async listarNegocios(pagina = 1, limite = 20) {
    const skip = (pagina - 1) * limite;
    const [datos, total] = await Promise.all([
      this.prisma.negocios.findMany({
        orderBy: { creado_en: 'desc' },
        skip,
        take: limite,
        include: {
          suscripciones_negocio: {
            take: 1,
            orderBy: { creado_en: 'desc' },
            include: { planes_suscripcion: { select: { codigo: true, nombre: true } } },
          },
          _count: { select: { establecimientos: true, empleados: true } },
        },
      }),
      this.prisma.negocios.count(),
    ]);
    return { datos, total, pagina, limite };
  }

  async cambiarEstadoNegocio(negocioId: string, estado: estado_negocio) {
    const neg = await this.prisma.negocios.findUnique({
      where: { id: negocioId },
      select: { id: true },
    });
    if (!neg) throw new NotFoundException('Negocio no encontrado');

    return this.prisma.negocios.update({
      where: { id: negocioId },
      data: { estado, actualizado_en: new Date() },
    });
  }

  async cambiarEstadoSuscripcion(
    suscripcionId: string,
    estado: estado_suscripcion,
  ) {
    const sub = await this.prisma.suscripciones_negocio.findUnique({
      where: { id: suscripcionId },
      select: { id: true },
    });
    if (!sub) throw new NotFoundException('Suscripción no encontrada');

    return this.prisma.suscripciones_negocio.update({
      where: { id: suscripcionId },
      data: { estado, actualizado_en: new Date() },
    });
  }

  async metricasGlobales() {
    const [negocios, establecimientos, usuarios, ordenes] = await Promise.all([
      this.prisma.negocios.count({ where: { estado: 'ACTIVO' } }),
      this.prisma.establecimientos.count({ where: { esta_activo: true } }),
      this.prisma.usuarios.count({ where: { esta_activo: true } }),
      this.prisma.ordenes_venta.aggregate({
        where: { estado_pago: 'EXITOSO' },
        _sum: { total_cobrado: true },
        _count: { id: true },
      }),
    ]);

    return {
      negocios_activos: negocios,
      establecimientos_activos: establecimientos,
      usuarios_activos: usuarios,
      total_ordenes_plataforma: ordenes._count.id,
      volumen_transaccionado: ordenes._sum.total_cobrado ?? 0,
    };
  }

  async crearPais(dto: CrearPaisDto) {
    return this.prisma.paises.create({
      data: {
        codigo_iso: dto.codigo_iso.toUpperCase(),
        nombre: dto.nombre,
        codigo_telefono: dto.codigo_telefono,
        moneda_defecto: dto.moneda_defecto.toUpperCase(),
      },
    });
  }

  async actualizarPais(id: string, dto: ActualizarPaisDto) {
    const existe = await this.prisma.paises.findUnique({ where: { id }, select: { id: true } });
    if (!existe) throw new NotFoundException('País no encontrado');
    return this.prisma.paises.update({
      where: { id },
      data: {
        ...(dto.nombre !== undefined ? { nombre: dto.nombre } : {}),
        ...(dto.codigo_telefono !== undefined ? { codigo_telefono: dto.codigo_telefono } : {}),
        ...(dto.moneda_defecto !== undefined ? { moneda_defecto: dto.moneda_defecto.toUpperCase() } : {}),
        actualizado_en: new Date(),
      },
    });
  }

  async crearDepartamento(dto: CrearDepartamentoDto) {
    const pais = await this.prisma.paises.findUnique({ where: { id: dto.pais_id }, select: { id: true } });
    if (!pais) throw new NotFoundException('País no encontrado');
    return this.prisma.departamentos.create({
      data: {
        pais_id: dto.pais_id,
        nombre: dto.nombre,
        codigo: dto.codigo ?? null,
      },
    });
  }

  async actualizarDepartamento(id: string, dto: ActualizarDepartamentoDto) {
    const existe = await this.prisma.departamentos.findUnique({ where: { id }, select: { id: true } });
    if (!existe) throw new NotFoundException('Departamento no encontrado');
    return this.prisma.departamentos.update({
      where: { id },
      data: {
        ...(dto.nombre !== undefined ? { nombre: dto.nombre } : {}),
        ...(dto.codigo !== undefined ? { codigo: dto.codigo } : {}),
        actualizado_en: new Date(),
      },
    });
  }

  async crearCiudad(dto: CrearCiudadDto) {
    const dep = await this.prisma.departamentos.findUnique({ where: { id: dto.departamento_id }, select: { id: true } });
    if (!dep) throw new NotFoundException('Departamento no encontrado');
    return this.prisma.ciudades.create({
      data: {
        departamento_id: dto.departamento_id,
        nombre: dto.nombre,
      },
    });
  }

  async actualizarCiudad(id: string, dto: ActualizarCiudadDto) {
    const existe = await this.prisma.ciudades.findUnique({ where: { id }, select: { id: true } });
    if (!existe) throw new NotFoundException('Ciudad no encontrada');
    return this.prisma.ciudades.update({
      where: { id },
      data: { nombre: dto.nombre, actualizado_en: new Date() },
    });
  }
}
