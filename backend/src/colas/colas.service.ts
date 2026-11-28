import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { estado_ticket } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { CrearTicketDto } from './dto/crear-ticket.dto';
import { TransferirTicketDto } from './dto/transferir-ticket.dto';
import { DisponibilidadColaService } from './disponibilidad-cola.service';
import { LockService } from './lock.service';

@Injectable()
export class ColasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lockService: LockService,
    private readonly disponibilidad: DisponibilidadColaService,
  ) {}

  async listarColaActiva(
    negocioId: string,
    establecimientoId: string,
    empleadoId?: string,
  ) {
    const fechaCola = this.disponibilidad.obtenerFechaColaBolivia();

    return this.prisma.withRls((tx) =>
      tx.tickets_cola.findMany({
        where: {
          negocio_id: negocioId,
          establecimiento_id: establecimientoId,
          fecha_cola: fechaCola,
          estado: { in: ['ESPERANDO', 'LLAMADO', 'EN_ATENCION', 'PAUSADO'] },
          ...(empleadoId ? { empleado_id: empleadoId } : {}),
        },
        include: {
          empleados: { select: { id: true, nombre_publico: true, url_foto: true } },
          clientes: {
            select: {
              id: true,
              usuarios: { select: { nombre_completo: true, telefono: true } },
            },
          },
          ticket_servicios: {
            orderBy: { orden: 'asc' },
            include: { servicios: { select: { id: true, nombre: true } } },
          },
        },
        orderBy: [
          { nivel_prioridad: 'desc' },
          { posicion_cola: 'asc' },
          { creado_en: 'asc' },
        ],
      }),
    );
  }

  async obtenerTicket(negocioId: string, ticketId: string) {
    return this.prisma.withRls(async (tx) => {
      const ticket = await tx.tickets_cola.findFirst({
        where: { id: ticketId, negocio_id: negocioId },
        include: {
          empleados: { select: { id: true, nombre_publico: true } },
          ticket_servicios: {
            orderBy: { orden: 'asc' },
            include: { servicios: { select: { id: true, nombre: true } } },
          },
          historial_estados_ticket: { orderBy: { cambiado_en: 'asc' } },
        },
      });
      if (!ticket) throw new NotFoundException('Ticket no encontrado');
      return ticket;
    });
  }

  async obtenerPosicionTicket(negocioId: string, ticketId: string) {
    return this.prisma.withRls(async (tx) => {
      const ticket = await tx.tickets_cola.findFirst({
        where: { id: ticketId, negocio_id: negocioId },
        select: {
          id: true,
          numero_ticket: true,
          estado: true,
          posicion_cola: true,
          inicio_estimado_en: true,
          empleado_id: true,
          establecimiento_id: true,
          fecha_cola: true,
        },
      });
      if (!ticket) throw new NotFoundException('Ticket no encontrado');

      const personasAdelante =
        ticket.estado === 'ESPERANDO' && ticket.posicion_cola !== null
          ? await tx.tickets_cola.count({
              where: {
                negocio_id: negocioId,
                establecimiento_id: ticket.establecimiento_id,
                empleado_id: ticket.empleado_id,
                fecha_cola: ticket.fecha_cola,
                estado: { in: ['ESPERANDO', 'LLAMADO', 'EN_ATENCION'] },
                posicion_cola: { lt: ticket.posicion_cola },
              },
            })
          : 0;

      return {
        ticket_id: ticket.id,
        numero_ticket: ticket.numero_ticket,
        estado: ticket.estado,
        posicion_cola: ticket.posicion_cola,
        personas_adelante: personasAdelante,
        inicio_estimado_en: ticket.inicio_estimado_en,
      };
    });
  }

  async crearTicket(negocioId: string, userId: string, dto: CrearTicketDto) {
    if (!dto.cliente_id && !dto.nombre_invitado) {
      throw new BadRequestException(
        'Debe especificar cliente_id o nombre_invitado',
      );
    }

    const fechaCola = this.disponibilidad.obtenerFechaColaBolivia();

    return this.prisma.withRls(async (tx) => {
      // 1. Advisory lock por empleado para evitar race conditions
      const lockOk = await this.lockService.adquirirLockEmpleado(
        dto.empleado_id,
        tx,
      );
      if (!lockOk) {
        throw new ConflictException('EMPLEADO_OCUPADO_CONCURRENTEMENTE');
      }

      // 2. Validar empleado activo y asignado a la sucursal
      const asignacion = await tx.empleado_establecimientos.findFirst({
        where: {
          negocio_id: negocioId,
          empleado_id: dto.empleado_id,
          establecimiento_id: dto.establecimiento_id,
          esta_activo: true,
          empleados: {
            eliminado_en: null,
            estado_laboral: 'ACTIVO',
            disponible_para_cola: true,
          },
        },
      });

      if (!asignacion) {
        throw new ConflictException(
          'El empleado no está disponible para cola en este establecimiento',
        );
      }

      // 3. Evitar ticket duplicado activo para el mismo cliente en la sucursal
      if (dto.cliente_id) {
        const duplicado = await tx.tickets_cola.findFirst({
          where: {
            negocio_id: negocioId,
            establecimiento_id: dto.establecimiento_id,
            cliente_id: dto.cliente_id,
            fecha_cola: fechaCola,
            estado: { in: ['ESPERANDO', 'LLAMADO', 'EN_ATENCION', 'PAUSADO'] },
          },
          select: { id: true, numero_ticket: true },
        });
        if (duplicado) {
          throw new ConflictException(
            `El cliente ya tiene el ticket activo ${duplicado.numero_ticket} en esta sucursal`,
          );
        }
      }

      // 4. Resolver servicios + overrides y calcular posición/tiempos
      const { items, precioTotal, duracionTotalMin } =
        await this.disponibilidad.resolverServicios(
          negocioId,
          dto.establecimiento_id,
          dto.empleado_id,
          dto.servicio_ids,
          tx,
        );

      const { posicion, inicioEstimado, finEstimado, numeroTicket } =
        await this.disponibilidad.calcularPosicionYVentana(
          dto.establecimiento_id,
          dto.empleado_id,
          fechaCola,
          duracionTotalMin,
          tx,
        );

      // 5. Crear ticket + servicios + historial + outbox atómicamente
      const ticket = await tx.tickets_cola.create({
        data: {
          negocio_id: negocioId,
          establecimiento_id: dto.establecimiento_id,
          empleado_id: dto.empleado_id,
          cliente_id: dto.cliente_id,
          cita_id: dto.cita_id,
          numero_ticket: numeroTicket,
          fecha_cola: fechaCola,
          origen: dto.origen ?? 'PRESENCIAL',
          modo_asignacion: dto.modo_asignacion ?? 'MANUAL',
          estado: 'ESPERANDO',
          nivel_prioridad: dto.nivel_prioridad ?? 0,
          posicion_cola: posicion,
          duracion_total_estimada_min: duracionTotalMin,
          precio_total: precioTotal,
          inicio_estimado_en: inicioEstimado,
          fin_estimado_en: finEstimado,
          nombre_invitado: dto.nombre_invitado,
          telefono_invitado: dto.telefono_invitado,
        },
      });

      await tx.ticket_servicios.createMany({
        data: items.map((item) => ({
          negocio_id: negocioId,
          ticket_id: ticket.id,
          servicio_id: item.servicio_id,
          orden: item.orden,
          precio_unitario: item.precio_unitario,
          duracion_estimada_min: item.duracion_estimada_min,
        })),
      });

      await tx.historial_estados_ticket.create({
        data: {
          negocio_id: negocioId,
          ticket_id: ticket.id,
          estado_anterior: null,
          estado_nuevo: 'ESPERANDO',
          cambiado_por_usuario_id: userId,
          motivo: 'Creación de ticket en cola',
        },
      });

      await tx.eventos_outbox.create({
        data: {
          negocio_id: negocioId,
          agregado_tipo: 'TICKET_COLA',
          agregado_id: ticket.id,
          canal_redis: `cola:establecimiento:${dto.establecimiento_id}`,
          tipo_evento: 'TICKET_CREADO',
          payload: {
            ticket_id: ticket.id,
            numero_ticket: ticket.numero_ticket,
            establecimiento_id: dto.establecimiento_id,
            empleado_id: dto.empleado_id,
            posicion_cola: posicion,
          },
        },
      });

      return tx.tickets_cola.findUnique({
        where: { id: ticket.id },
        include: { ticket_servicios: true },
      });
    });
  }

  async llamarTicket(negocioId: string, ticketId: string, userId: string) {
    return this.transicionarEstado(
      negocioId,
      ticketId,
      userId,
      ['ESPERANDO'],
      'LLAMADO',
      'TICKET_LLAMADO',
      { llamado_en: new Date() },
      'Llamado a atención',
    );
  }

  async iniciarAtencion(negocioId: string, ticketId: string, userId: string) {
    return this.transicionarEstado(
      negocioId,
      ticketId,
      userId,
      ['ESPERANDO', 'LLAMADO'],
      'EN_ATENCION',
      'TICKET_EN_ATENCION',
      { iniciado_en: new Date() },
      'Inicio de atención',
    );
  }

  async pausarTicket(negocioId: string, ticketId: string, userId: string) {
    return this.transicionarEstado(
      negocioId,
      ticketId,
      userId,
      ['EN_ATENCION'],
      'PAUSADO',
      'TICKET_PAUSADO',
      { pausado_en: new Date() },
      'Atención pausada',
    );
  }

  async reanudarTicket(negocioId: string, ticketId: string, userId: string) {
    return this.prisma.withRls(async (tx) => {
      const actual = await tx.tickets_cola.findFirst({
        where: { id: ticketId, negocio_id: negocioId },
      });
      if (!actual) throw new NotFoundException('Ticket no encontrado');
      if (actual.estado !== 'PAUSADO') {
        throw new ConflictException(
          `No se puede reanudar un ticket en estado ${actual.estado}`,
        );
      }

      const pausaExtra = actual.pausado_en
        ? Math.max(0, Math.floor((Date.now() - actual.pausado_en.getTime()) / 1000))
        : 0;

      return this.aplicarTransicion(
        tx,
        negocioId,
        actual.id,
        actual.establecimiento_id,
        actual.estado,
        'EN_ATENCION',
        'TICKET_REANUDADO',
        userId,
        {
          pausado_en: null,
          segundos_pausados: actual.segundos_pausados + pausaExtra,
        },
        'Atención reanudada',
      );
    });
  }

  async completarTicket(negocioId: string, ticketId: string, userId: string) {
    return this.transicionarEstado(
      negocioId,
      ticketId,
      userId,
      ['EN_ATENCION', 'PAUSADO'],
      'COMPLETADO',
      'TICKET_COMPLETADO',
      { completado_en: new Date(), posicion_cola: null },
      'Servicio completado',
    );
  }

  async marcarNoAsistio(negocioId: string, ticketId: string, userId: string) {
    return this.transicionarEstado(
      negocioId,
      ticketId,
      userId,
      ['ESPERANDO', 'LLAMADO'],
      'NO_ASISTIO',
      'TICKET_NO_ASISTIO',
      { cancelado_en: new Date(), posicion_cola: null },
      'Cliente no asistió al llamado',
    );
  }

  async cancelarTicket(
    negocioId: string,
    ticketId: string,
    userId: string,
    motivo?: string,
  ) {
    return this.transicionarEstado(
      negocioId,
      ticketId,
      userId,
      ['ESPERANDO', 'LLAMADO'],
      'CANCELADO',
      'TICKET_CANCELADO',
      {
        cancelado_en: new Date(),
        posicion_cola: null,
        motivo_cancelacion: motivo ?? 'Cancelado por usuario',
      },
      motivo ?? 'Cancelado',
    );
  }

  async transferirTicket(
    negocioId: string,
    ticketId: string,
    userId: string,
    dto: TransferirTicketDto,
  ) {
    return this.prisma.withRls(async (tx) => {
      const actual = await tx.tickets_cola.findFirst({
        where: { id: ticketId, negocio_id: negocioId },
        include: { ticket_servicios: { orderBy: { orden: 'asc' } } },
      });
      if (!actual) throw new NotFoundException('Ticket no encontrado');

      if (!['ESPERANDO', 'LLAMADO', 'PAUSADO'].includes(actual.estado)) {
        throw new ConflictException(
          `No se puede transferir un ticket en estado ${actual.estado}`,
        );
      }

      if (actual.empleado_id === dto.nuevo_empleado_id) {
        throw new BadRequestException('El empleado destino es el mismo actual');
      }

      // Lock ordenado por UUID para prevenir deadlocks
      const locksOk = await this.lockService.adquirirLocksOrdenados(
        actual.empleado_id,
        dto.nuevo_empleado_id,
        tx,
      );
      if (!locksOk) {
        throw new ConflictException('EMPLEADO_OCUPADO_CONCURRENTEMENTE');
      }

      const asignacionDestino = await tx.empleado_establecimientos.findFirst({
        where: {
          negocio_id: negocioId,
          empleado_id: dto.nuevo_empleado_id,
          establecimiento_id: actual.establecimiento_id,
          esta_activo: true,
          empleados: {
            eliminado_en: null,
            estado_laboral: 'ACTIVO',
            disponible_para_cola: true,
          },
        },
      });
      if (!asignacionDestino) {
        throw new ConflictException(
          'El barbero destino no está disponible en esta sucursal',
        );
      }

      await this.aplicarTransicion(
        tx,
        negocioId,
        actual.id,
        actual.establecimiento_id,
        actual.estado,
        'TRANSFERIDO',
        'TICKET_TRANSFERIDO',
        userId,
        { posicion_cola: null },
        dto.motivo ?? `Transferido a empleado ${dto.nuevo_empleado_id}`,
      );

      const { posicion, inicioEstimado, finEstimado, numeroTicket } =
        await this.disponibilidad.calcularPosicionYVentana(
          actual.establecimiento_id,
          dto.nuevo_empleado_id,
          actual.fecha_cola,
          actual.duracion_total_estimada_min,
          tx,
        );

      const nuevoTicket = await tx.tickets_cola.create({
        data: {
          negocio_id: negocioId,
          establecimiento_id: actual.establecimiento_id,
          empleado_id: dto.nuevo_empleado_id,
          cliente_id: actual.cliente_id,
          cita_id: actual.cita_id,
          ticket_origen_id: actual.id,
          numero_ticket: numeroTicket,
          fecha_cola: actual.fecha_cola,
          origen: actual.origen,
          modo_asignacion: 'MANUAL',
          estado: 'ESPERANDO',
          nivel_prioridad: actual.nivel_prioridad,
          posicion_cola: posicion,
          duracion_total_estimada_min: actual.duracion_total_estimada_min,
          precio_total: actual.precio_total,
          inicio_estimado_en: inicioEstimado,
          fin_estimado_en: finEstimado,
          nombre_invitado: actual.nombre_invitado,
          telefono_invitado: actual.telefono_invitado,
        },
      });

      if (actual.ticket_servicios.length > 0) {
        await tx.ticket_servicios.createMany({
          data: actual.ticket_servicios.map((ts) => ({
            negocio_id: negocioId,
            ticket_id: nuevoTicket.id,
            servicio_id: ts.servicio_id,
            orden: ts.orden,
            precio_unitario: ts.precio_unitario,
            duracion_estimada_min: ts.duracion_estimada_min,
          })),
        });
      }

      await tx.eventos_outbox.create({
        data: {
          negocio_id: negocioId,
          agregado_tipo: 'TICKET_COLA',
          agregado_id: nuevoTicket.id,
          canal_redis: `cola:establecimiento:${actual.establecimiento_id}`,
          tipo_evento: 'TICKET_CREADO',
          payload: {
            ticket_id: nuevoTicket.id,
            ticket_origen_id: actual.id,
            empleado_id: dto.nuevo_empleado_id,
            posicion_cola: posicion,
          },
        },
      });

      return nuevoTicket;
    });
  }

  // ─── Helpers privados ────────────────────────────────────────────────────

  private async transicionarEstado(
    negocioId: string,
    ticketId: string,
    userId: string,
    estadosPermitidos: estado_ticket[],
    nuevoEstado: estado_ticket,
    tipoEvento: string,
    camposExtra: Record<string, unknown>,
    motivo: string,
  ) {
    return this.prisma.withRls(async (tx) => {
      const actual = await tx.tickets_cola.findFirst({
        where: { id: ticketId, negocio_id: negocioId },
      });
      if (!actual) throw new NotFoundException('Ticket no encontrado');

      if (!estadosPermitidos.includes(actual.estado)) {
        throw new ConflictException(
          `Transición inválida: ${actual.estado} → ${nuevoEstado}`,
        );
      }

      return this.aplicarTransicion(
        tx,
        negocioId,
        actual.id,
        actual.establecimiento_id,
        actual.estado,
        nuevoEstado,
        tipoEvento,
        userId,
        camposExtra,
        motivo,
      );
    });
  }

  private async aplicarTransicion(
    tx: Parameters<Parameters<PrismaService['withRls']>[0]>[0],
    negocioId: string,
    ticketId: string,
    establecimientoId: string,
    estadoAnterior: estado_ticket,
    estadoNuevo: estado_ticket,
    tipoEvento: string,
    userId: string,
    camposExtra: Record<string, unknown>,
    motivo: string,
  ) {
    const actualizado = await tx.tickets_cola.update({
      where: { id: ticketId },
      data: {
        estado: estadoNuevo,
        ...camposExtra,
        actualizado_en: new Date(),
      },
    });

    await tx.historial_estados_ticket.create({
      data: {
        negocio_id: negocioId,
        ticket_id: ticketId,
        estado_anterior: estadoAnterior,
        estado_nuevo: estadoNuevo,
        cambiado_por_usuario_id: userId,
        motivo,
      },
    });

    await tx.eventos_outbox.create({
      data: {
        negocio_id: negocioId,
        agregado_tipo: 'TICKET_COLA',
        agregado_id: ticketId,
        canal_redis: `cola:establecimiento:${establecimientoId}`,
        tipo_evento: tipoEvento,
        payload: {
          ticket_id: ticketId,
          establecimiento_id: establecimientoId,
          estado_anterior: estadoAnterior,
          estado_nuevo: estadoNuevo,
        },
      },
    });

    return actualizado;
  }

  async pantallaTurnos(establecimientoId: string) {
    const fechaCola = this.disponibilidad.obtenerFechaColaBolivia();
    const tickets = await this.prisma.tickets_cola.findMany({
      where: {
        establecimiento_id: establecimientoId,
        fecha_cola: fechaCola,
        estado: { in: ['LLAMADO', 'EN_ATENCION', 'ESPERANDO'] },
      },
      select: {
        id: true,
        numero_ticket: true,
        estado: true,
        posicion_cola: true,
        nombre_invitado: true,
        empleados: { select: { id: true, nombre_publico: true } },
        clientes: {
          select: { usuarios: { select: { nombre_completo: true } } },
        },
      },
      orderBy: [{ estado: 'asc' }, { posicion_cola: 'asc' }, { creado_en: 'asc' }],
      take: 30,
    });

    return {
      llamados_y_en_atencion: tickets.filter((t) =>
        ['LLAMADO', 'EN_ATENCION'].includes(t.estado),
      ),
      en_espera: tickets.filter((t) => t.estado === 'ESPERANDO'),
    };
  }

  async listarServiciosTicket(negocioId: string, ticketId: string) {
    return this.prisma.withRls(async (tx) => {
      const ticket = await tx.tickets_cola.findFirst({
        where: { id: ticketId, negocio_id: negocioId },
        select: { id: true },
      });
      if (!ticket) throw new NotFoundException('Ticket no encontrado');

      return tx.ticket_servicios.findMany({
        where: { ticket_id: ticketId, negocio_id: negocioId },
        include: { servicios: { select: { id: true, nombre: true } } },
        orderBy: { orden: 'asc' },
      });
    });
  }

  async agregarServicioTicket(
    negocioId: string,
    ticketId: string,
    servicioId: string,
  ) {
    return this.prisma.withRls(async (tx) => {
      const ticket = await tx.tickets_cola.findFirst({
        where: { id: ticketId, negocio_id: negocioId },
        select: {
          id: true,
          estado: true,
          precio_total: true,
          duracion_total_estimada_min: true,
        },
      });
      if (!ticket) throw new NotFoundException('Ticket no encontrado');
      if (['COMPLETADO', 'CANCELADO', 'NO_ASISTIO'].includes(ticket.estado)) {
        throw new ConflictException(
          `No se pueden agregar servicios a un ticket ${ticket.estado}`,
        );
      }

      const srv = await tx.servicios.findFirst({
        where: { id: servicioId, negocio_id: negocioId, eliminado_en: null },
        select: { id: true, precio_base: true, duracion_base_min: true },
      });
      if (!srv) throw new NotFoundException('Servicio no encontrado');

      const ultimo = await tx.ticket_servicios.findFirst({
        where: { ticket_id: ticketId },
        orderBy: { orden: 'desc' },
        select: { orden: true },
      });

      const ts = await tx.ticket_servicios.create({
        data: {
          negocio_id: negocioId,
          ticket_id: ticketId,
          servicio_id: servicioId,
          orden: (ultimo?.orden ?? 0) + 1,
          precio_unitario: srv.precio_base,
          duracion_estimada_min: srv.duracion_base_min,
        },
      });

      await tx.tickets_cola.update({
        where: { id: ticketId },
        data: {
          precio_total: ticket.precio_total.add(srv.precio_base),
          duracion_total_estimada_min:
            ticket.duracion_total_estimada_min + srv.duracion_base_min,
          actualizado_en: new Date(),
        },
      });

      return ts;
    });
  }

  async historialEstadosTicket(negocioId: string, ticketId: string) {
    return this.prisma.withRls(async (tx) => {
      const ticket = await tx.tickets_cola.findFirst({
        where: { id: ticketId, negocio_id: negocioId },
        select: { id: true },
      });
      if (!ticket) throw new NotFoundException('Ticket no encontrado');

      return tx.historial_estados_ticket.findMany({
        where: { ticket_id: ticketId, negocio_id: negocioId },
        include: {
          usuarios: { select: { id: true, nombre_completo: true } },
        },
        orderBy: { cambiado_en: 'asc' },
      });
    });
  }
}
