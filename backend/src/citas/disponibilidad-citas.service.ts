import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

type TxClient = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
>;

@Injectable()
export class DisponibilidadCitasService {
  /**
   * Verifica que el empleado no tenga ausencias ni citas solapadas en el rango solicitado.
   */
  async validarSlotDisponible(
    negocioId: string,
    empleadoId: string,
    inicio: Date,
    fin: Date,
    tx: TxClient,
    excluirCitaId?: string,
  ): Promise<void> {
    const ausencia = await tx.ausencias_empleado.findFirst({
      where: {
        negocio_id: negocioId,
        empleado_id: empleadoId,
        esta_aprobado: true,
        inicia_en: { lt: fin },
        termina_en: { gt: inicio },
      },
      select: { id: true, tipo_ausencia: true },
    });

    if (ausencia) {
      throw new ConflictException(
        `El empleado tiene una ausencia registrada (${ausencia.tipo_ausencia}) en ese horario`,
      );
    }

    const solapada = await tx.citas_programadas.findFirst({
      where: {
        negocio_id: negocioId,
        empleado_id: empleadoId,
        estado: { in: ['PENDIENTE', 'CONFIRMADA', 'EN_RECEPCION'] },
        inicio_programado: { lt: fin },
        fin_programado: { gt: inicio },
        ...(excluirCitaId ? { id: { not: excluirCitaId } } : {}),
      },
      select: { id: true },
    });

    if (solapada) {
      throw new ConflictException(
        'El empleado ya tiene una cita programada en ese rango horario',
      );
    }
  }
}
