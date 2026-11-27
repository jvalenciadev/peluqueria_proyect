import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateAusenciaDto } from './dto/create-ausencia.dto';
import { CreateHorarioDto } from './dto/create-horario.dto';

function parseHoraUtc(hhmm: string): Date {
  return new Date(`1970-01-01T${hhmm}:00.000Z`);
}

@Injectable()
export class HorariosService {
  constructor(private readonly prisma: PrismaService) {}

  async listarHorarios(negocioId: string, empleadoId: string) {
    return this.prisma.withRls((tx) =>
      tx.horarios_empleado.findMany({
        where: {
          negocio_id: negocioId,
          empleado_id: empleadoId,
          esta_activo: true,
        },
        orderBy: [{ dia_semana: 'asc' }, { hora_inicio: 'asc' }],
      }),
    );
  }

  async crearHorario(
    negocioId: string,
    empleadoId: string,
    dto: CreateHorarioDto,
  ) {
    if (dto.hora_inicio >= dto.hora_fin) {
      throw new BadRequestException(
        'hora_inicio debe ser menor que hora_fin',
      );
    }

    return this.prisma.withRls(async (tx) => {
      const [emp, est] = await Promise.all([
        tx.empleados.findFirst({
          where: { id: empleadoId, negocio_id: negocioId, eliminado_en: null },
          select: { id: true },
        }),
        tx.establecimientos.findFirst({
          where: {
            id: dto.establecimiento_id,
            negocio_id: negocioId,
            eliminado_en: null,
          },
          select: { id: true },
        }),
      ]);
      if (!emp) throw new NotFoundException('Empleado no encontrado');
      if (!est) throw new NotFoundException('Establecimiento no encontrado');

      return tx.horarios_empleado.create({
        data: {
          negocio_id: negocioId,
          empleado_id: empleadoId,
          establecimiento_id: dto.establecimiento_id,
          dia_semana: dto.dia_semana,
          hora_inicio: parseHoraUtc(dto.hora_inicio),
          hora_fin: parseHoraUtc(dto.hora_fin),
          es_descanso: dto.es_descanso ?? false,
          ...(dto.vigente_desde
            ? { vigente_desde: new Date(dto.vigente_desde) }
            : {}),
          ...(dto.vigente_hasta
            ? { vigente_hasta: new Date(dto.vigente_hasta) }
            : {}),
        },
      });
    });
  }

  async eliminarHorario(
    negocioId: string,
    empleadoId: string,
    horarioId: string,
  ): Promise<void> {
    await this.prisma.withRls(async (tx) => {
      const horario = await tx.horarios_empleado.findFirst({
        where: {
          id: horarioId,
          empleado_id: empleadoId,
          negocio_id: negocioId,
        },
        select: { id: true },
      });
      if (!horario) throw new NotFoundException('Horario no encontrado');

      await tx.horarios_empleado.delete({ where: { id: horarioId } });
    });
  }

  async listarAusencias(negocioId: string, empleadoId: string) {
    return this.prisma.withRls((tx) =>
      tx.ausencias_empleado.findMany({
        where: { negocio_id: negocioId, empleado_id: empleadoId },
        orderBy: { inicia_en: 'desc' },
      }),
    );
  }

  async crearAusencia(
    negocioId: string,
    empleadoId: string,
    dto: CreateAusenciaDto,
  ) {
    const inicio = new Date(dto.inicia_en);
    const fin = new Date(dto.termina_en);
    if (inicio >= fin) {
      throw new BadRequestException(
        'inicia_en debe ser anterior a termina_en',
      );
    }

    return this.prisma.withRls(async (tx) => {
      const emp = await tx.empleados.findFirst({
        where: { id: empleadoId, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!emp) throw new NotFoundException('Empleado no encontrado');

      return tx.ausencias_empleado.create({
        data: {
          negocio_id: negocioId,
          empleado_id: empleadoId,
          establecimiento_id: dto.establecimiento_id,
          tipo_ausencia: dto.tipo_ausencia,
          inicia_en: inicio,
          termina_en: fin,
          notas: dto.notas,
          esta_aprobado: dto.esta_aprobado ?? true,
        },
      });
    });
  }

  async eliminarAusencia(
    negocioId: string,
    empleadoId: string,
    ausenciaId: string,
  ): Promise<void> {
    await this.prisma.withRls(async (tx) => {
      const ausencia = await tx.ausencias_empleado.findFirst({
        where: {
          id: ausenciaId,
          empleado_id: empleadoId,
          negocio_id: negocioId,
        },
        select: { id: true },
      });
      if (!ausencia) throw new NotFoundException('Ausencia no encontrada');

      await tx.ausencias_empleado.delete({ where: { id: ausenciaId } });
    });
  }
}
