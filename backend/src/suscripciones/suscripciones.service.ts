import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { CambiarPlanDto } from './dto/suscripciones.dto';

@Injectable()
export class SuscripcionesService {
  constructor(private readonly prisma: PrismaService) {}

  async listarPlanes() {
    return this.prisma.planes_suscripcion.findMany({
      where: { esta_activo: true },
      orderBy: { precio_mensual: 'asc' },
    });
  }

  async obtenerActual(negocioId: string) {
    return this.prisma.withRls(async (tx) => {
      const sub = await tx.suscripciones_negocio.findFirst({
        where: { negocio_id: negocioId },
        orderBy: { creado_en: 'desc' },
        include: { planes_suscripcion: true },
      });
      if (!sub) throw new NotFoundException('Suscripción no encontrada');
      return sub;
    });
  }

  async cambiarPlan(negocioId: string, dto: CambiarPlanDto) {
    return this.prisma.withRls(async (tx) => {
      const plan = await tx.planes_suscripcion.findFirst({
        where: { id: dto.plan_id, esta_activo: true },
        select: { id: true },
      });
      if (!plan) throw new NotFoundException('Plan de suscripción no encontrado');

      const actual = await tx.suscripciones_negocio.findFirst({
        where: { negocio_id: negocioId },
        orderBy: { creado_en: 'desc' },
      });
      if (!actual) throw new NotFoundException('Suscripción no encontrada');

      return tx.suscripciones_negocio.update({
        where: { id: actual.id },
        data: {
          plan_id: dto.plan_id,
          ciclo_facturacion: dto.ciclo_facturacion,
          actualizado_en: new Date(),
        },
        include: { planes_suscripcion: true },
      });
    });
  }

  async listarPagos(negocioId: string) {
    return this.prisma.withRls((tx) =>
      tx.pagos_saas.findMany({
        where: { negocio_id: negocioId },
        orderBy: { creado_en: 'desc' },
      }),
    );
  }

  async cancelarSuscripcion(negocioId: string) {
    return this.prisma.withRls(async (tx) => {
      const actual = await tx.suscripciones_negocio.findFirst({
        where: { negocio_id: negocioId },
        orderBy: { creado_en: 'desc' },
      });
      if (!actual) throw new NotFoundException('Suscripción no encontrada');

      return tx.suscripciones_negocio.update({
        where: { id: actual.id },
        data: {
          estado: 'CANCELADA',
          cancelar_al_final_periodo: true,
          actualizado_en: new Date(),
        },
      });
    });
  }

  async procesarWebhookPago(payload: {
    negocio_id: string;
    suscripcion_id: string;
    monto: number;
    moneda?: string;
    referencia_pasarela: string;
    pasarela?: string;
  }) {
    if (!payload.negocio_id || !payload.suscripcion_id || !payload.monto) {
      throw new BadRequestException('Payload de webhook incompleto');
    }

    const ahora = new Date();
    const fin = new Date(ahora.getTime() + 30 * 86_400_000);

    const pago = await this.prisma.pagos_saas.create({
      data: {
        negocio_id: payload.negocio_id,
        suscripcion_id: payload.suscripcion_id,
        monto: new Prisma.Decimal(payload.monto),
        moneda: payload.moneda ?? 'USD',
        pasarela: payload.pasarela ?? 'STRIPE',
        id_transaccion_pasarela: payload.referencia_pasarela,
        estado_pago: 'EXITOSO',
        pagado_en: ahora,
        inicio_periodo_facturado: ahora,
        fin_periodo_facturado: fin,
      },
    });

    await this.prisma.suscripciones_negocio.update({
      where: { id: payload.suscripcion_id },
      data: {
        estado: 'ACTIVA',
        inicio_periodo_actual: ahora,
        fin_periodo_actual: fin,
        actualizado_en: ahora,
      },
    });

    return { recibido: true, pago_id: pago.id };
  }
}
