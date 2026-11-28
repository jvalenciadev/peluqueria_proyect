import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ColasService } from '../colas/colas.service';
import { PrismaService } from '../common/prisma/prisma.service';
import { DisponibilidadCitasService } from './disponibilidad-citas.service';
import { CheckinCitaDto } from './dto/checkin-cita.dto';
import { CrearCitaDto } from './dto/crear-cita.dto';
import { ReprogramarCitaDto } from './dto/reprogramar-cita.dto';

@Injectable()
export class CitasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly disponibilidad: DisponibilidadCitasService,
    private readonly colasService: ColasService,
  ) {}

  async listar(
    negocioId: string,
    establecimientoId?: string,
    fecha?: string,
  ) {
    let filtroFecha: { gte: Date; lt: Date } | undefined;
    if (fecha) {
      const inicio = new Date(`${fecha}T00:00:00-04:00`);
      const fin = new Date(inicio.getTime() + 24 * 60 * 60_000);
      filtroFecha = { gte: inicio, lt: fin };
    }

    return this.prisma.withRls((tx) =>
      tx.citas_programadas.findMany({
        where: {
          negocio_id: negocioId,
          ...(establecimientoId ? { establecimiento_id: establecimientoId } : {}),
          ...(filtroFecha ? { inicio_programado: filtroFecha } : {}),
        },
        include: {
          empleados: { select: { id: true, nombre_publico: true } },
          establecimientos: { select: { id: true, nombre: true } },
          clientes: {
            select: {
              id: true,
              usuarios: { select: { nombre_completo: true, telefono: true } },
            },
          },
        },
        orderBy: { inicio_programado: 'asc' },
      }),
    );
  }

  async crear(negocioId: string, dto: CrearCitaDto) {
    if (!dto.cliente_id && !dto.nombre_invitado) {
      throw new BadRequestException(
        'Debe especificar cliente_id o nombre_invitado',
      );
    }

    const inicio = new Date(dto.inicio_programado);
    const fin = new Date(dto.fin_programado);
    if (inicio >= fin) {
      throw new BadRequestException(
        'inicio_programado debe ser anterior a fin_programado',
      );
    }

    try {
      return await this.prisma.withRls(async (tx) => {
        await this.disponibilidad.validarSlotDisponible(
          negocioId,
          dto.empleado_id,
          inicio,
          fin,
          tx,
        );

        const cita = await tx.citas_programadas.create({
          data: {
            negocio_id: negocioId,
            establecimiento_id: dto.establecimiento_id,
            empleado_id: dto.empleado_id,
            cliente_id: dto.cliente_id,
            nombre_invitado: dto.nombre_invitado,
            telefono_invitado: dto.telefono_invitado,
            inicio_programado: inicio,
            fin_programado: fin,
            estado: 'CONFIRMADA',
            notas: dto.notas,
          },
        });

        await tx.eventos_outbox.create({
          data: {
            negocio_id: negocioId,
            agregado_tipo: 'CITA',
            agregado_id: cita.id,
            canal_redis: `citas:establecimiento:${dto.establecimiento_id}`,
            tipo_evento: 'CITA_CREADA',
            payload: {
              cita_id: cita.id,
              establecimiento_id: dto.establecimiento_id,
              empleado_id: dto.empleado_id,
              inicio_programado: inicio.toISOString(),
            },
          },
        });

        return cita;
      });
    } catch (err) {
      // Captura constraint EXCLUDE USING gist (PostgreSQL 23P01)
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.message.includes('23P01')
      ) {
        throw new ConflictException(
          'El empleado ya tiene una cita superpuesta en ese horario',
        );
      }
      throw err;
    }
  }

  async reprogramar(negocioId: string, id: string, dto: ReprogramarCitaDto) {
    const inicio = new Date(dto.inicio_programado);
    const fin = new Date(dto.fin_programado);
    if (inicio >= fin) {
      throw new BadRequestException(
        'inicio_programado debe ser anterior a fin_programado',
      );
    }

    return this.prisma.withRls(async (tx) => {
      const actual = await tx.citas_programadas.findFirst({
        where: { id, negocio_id: negocioId },
      });
      if (!actual) throw new NotFoundException('Cita no encontrada');

      if (!['PENDIENTE', 'CONFIRMADA'].includes(actual.estado)) {
        throw new ConflictException(
          `No se puede reprogramar una cita en estado ${actual.estado}`,
        );
      }

      await this.disponibilidad.validarSlotDisponible(
        negocioId,
        actual.empleado_id,
        inicio,
        fin,
        tx,
        actual.id,
      );

      return tx.citas_programadas.update({
        where: { id },
        data: {
          inicio_programado: inicio,
          fin_programado: fin,
          ...(dto.notas !== undefined ? { notas: dto.notas } : {}),
          actualizado_en: new Date(),
        },
      });
    });
  }

  async cancelar(negocioId: string, id: string) {
    return this.prisma.withRls(async (tx) => {
      const actual = await tx.citas_programadas.findFirst({
        where: { id, negocio_id: negocioId },
      });
      if (!actual) throw new NotFoundException('Cita no encontrada');

      if (!['PENDIENTE', 'CONFIRMADA'].includes(actual.estado)) {
        throw new ConflictException(
          `No se puede cancelar una cita en estado ${actual.estado}`,
        );
      }

      return tx.citas_programadas.update({
        where: { id },
        data: { estado: 'CANCELADA', actualizado_en: new Date() },
      });
    });
  }

  async checkin(
    negocioId: string,
    id: string,
    userId: string,
    dto: CheckinCitaDto,
  ) {
    const cita = await this.prisma.withRls(async (tx) => {
      const actual = await tx.citas_programadas.findFirst({
        where: { id, negocio_id: negocioId },
      });
      if (!actual) throw new NotFoundException('Cita no encontrada');

      if (!['PENDIENTE', 'CONFIRMADA'].includes(actual.estado)) {
        throw new ConflictException(
          `No se puede hacer check-in de una cita en estado ${actual.estado}`,
        );
      }

      return tx.citas_programadas.update({
        where: { id },
        data: { estado: 'EN_RECEPCION', actualizado_en: new Date() },
      });
    });

    // Crear ticket en cola vinculado a la cita
    const ticket = await this.colasService.crearTicket(negocioId, userId, {
      establecimiento_id: cita.establecimiento_id,
      empleado_id: cita.empleado_id,
      cliente_id: cita.cliente_id ?? undefined,
      cita_id: cita.id,
      servicio_ids: dto.servicio_ids,
      origen: 'CITA',
      modo_asignacion: 'MANUAL',
      nivel_prioridad: 2,
      nombre_invitado: cita.nombre_invitado ?? undefined,
      telefono_invitado: cita.telefono_invitado ?? undefined,
    });

    return { cita, ticket };
  }

  async obtenerPorId(negocioId: string, id: string) {
    return this.prisma.withRls(async (tx) => {
      const cita = await tx.citas_programadas.findFirst({
        where: { id, negocio_id: negocioId },
        include: {
          empleados: { select: { id: true, nombre_publico: true } },
          establecimientos: { select: { id: true, nombre: true } },
          clientes: {
            select: {
              id: true,
              usuarios: { select: { nombre_completo: true, telefono: true } },
            },
          },
        },
      });
      if (!cita) throw new NotFoundException('Cita no encontrada');
      return cita;
    });
  }

  async obtenerDisponibilidad(
    negocioId: string,
    establecimientoId: string,
    empleadoId: string,
    fecha: string,
  ) {
    const inicioDia = new Date(`${fecha}T00:00:00-04:00`);
    const finDia = new Date(inicioDia.getTime() + 24 * 60 * 60_000);
    const diaSemana = inicioDia.getUTCDay();

    return this.prisma.withRls(async (tx) => {
      const [horarios, citas, ausencias] = await Promise.all([
        tx.horarios_empleado.findMany({
          where: {
            negocio_id: negocioId,
            establecimiento_id: establecimientoId,
            empleado_id: empleadoId,
            dia_semana: diaSemana,
            esta_activo: true,
            es_descanso: false,
          },
          orderBy: { hora_inicio: 'asc' },
        }),
        tx.citas_programadas.findMany({
          where: {
            negocio_id: negocioId,
            empleado_id: empleadoId,
            estado: { in: ['PENDIENTE', 'CONFIRMADA', 'EN_RECEPCION'] },
            inicio_programado: { lt: finDia },
            fin_programado: { gt: inicioDia },
          },
          select: { inicio_programado: true, fin_programado: true },
          orderBy: { inicio_programado: 'asc' },
        }),
        tx.ausencias_empleado.findMany({
          where: {
            negocio_id: negocioId,
            empleado_id: empleadoId,
            esta_aprobado: true,
            inicia_en: { lt: finDia },
            termina_en: { gt: inicioDia },
          },
          select: { inicia_en: true, termina_en: true },
        }),
      ]);

      return { fecha, establecimiento_id: establecimientoId, empleado_id: empleadoId, horarios, citas_ocupadas: citas, ausencias };
    });
  }
}
