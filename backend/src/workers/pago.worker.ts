import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

const INTERVALO_MS = 300_000;

@Injectable()
export class PagoWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PagoWorker.name);
  private intervalo: NodeJS.Timeout | null = null;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit(): void {
    this.intervalo = setInterval(() => void this.verificarSuscripciones(), INTERVALO_MS);
    this.logger.log('PagoWorker iniciado — verificación cada 5m');
  }

  onModuleDestroy(): void {
    if (this.intervalo) clearInterval(this.intervalo);
  }

  private async verificarSuscripciones(): Promise<void> {
    try {
      const vencidas = await this.prisma.suscripciones_negocio.updateMany({
        where: {
          estado: { in: ['ACTIVA', 'PRUEBA'] },
          fin_periodo_actual: { lt: new Date() },
        },
        data: { estado: 'MORA', actualizado_en: new Date() },
      });
      if (vencidas.count > 0) {
        this.logger.warn(`${vencidas.count} suscripciones pasadas a MORA`);
      }
    } catch (err: unknown) {
      this.logger.error(`PagoWorker error: ${String(err)}`);
    }
  }
}
