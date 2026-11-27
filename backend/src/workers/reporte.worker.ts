import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

const INTERVALO_MS = 3_600_000;

@Injectable()
export class ReporteWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ReporteWorker.name);
  private intervalo: NodeJS.Timeout | null = null;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit(): void {
    this.intervalo = setInterval(() => void this.generarSnapshot(), INTERVALO_MS);
    this.logger.log('ReporteWorker iniciado — snapshot cada 1h');
  }

  onModuleDestroy(): void {
    if (this.intervalo) clearInterval(this.intervalo);
  }

  private async generarSnapshot(): Promise<void> {
    try {
      const activos = await this.prisma.negocios.count({
        where: { estado: 'ACTIVO' },
      });
      this.logger.debug(`Snapshot horario: ${activos} negocios activos`);
    } catch (err: unknown) {
      this.logger.error(`ReporteWorker error: ${String(err)}`);
    }
  }
}
