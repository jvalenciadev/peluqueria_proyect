import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

const INTERVALO_HORA_MS = 3_600_000;

@Injectable()
export class LimpiezaWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(LimpiezaWorker.name);
  private intervalo: NodeJS.Timeout | null = null;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit(): void {
    this.intervalo = setInterval(() => void this.ejecutarLimpieza(), INTERVALO_HORA_MS);
    this.logger.log('LimpiezaWorker iniciado — ejecución cada 1h');
  }

  onModuleDestroy(): void {
    if (this.intervalo) clearInterval(this.intervalo);
  }

  private async ejecutarLimpieza(): Promise<void> {
    try {
      const ahora = new Date();
      const [idempotencia, cupones] = await Promise.all([
        this.prisma.claves_idempotencia.deleteMany({
          where: { expira_en: { lt: ahora } },
        }),
        this.prisma.cupones.updateMany({
          where: { estado: 'DISPONIBLE', expira_en: { lt: ahora } },
          data: { estado: 'EXPIRADO' },
        }),
      ]);
      if (idempotencia.count > 0 || cupones.count > 0) {
        this.logger.log(
          `Limpieza: ${idempotencia.count} idempotency keys, ${cupones.count} cupones expirados`,
        );
      }
    } catch (err: unknown) {
      this.logger.error(`LimpiezaWorker error: ${String(err)}`);
    }
  }
}
