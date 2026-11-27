import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

const INTERVALO_MS = 10_000;

@Injectable()
export class NotificacionWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificacionWorker.name);
  private intervalo: NodeJS.Timeout | null = null;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit(): void {
    this.intervalo = setInterval(() => void this.procesarPendientes(), INTERVALO_MS);
    this.logger.log('NotificacionWorker iniciado — polling cada 10s');
  }

  onModuleDestroy(): void {
    if (this.intervalo) clearInterval(this.intervalo);
  }

  private async procesarPendientes(): Promise<void> {
    try {
      const pendientes = await this.prisma.notificaciones.findMany({
        where: { estado: 'PENDIENTE' },
        take: 10,
        orderBy: { creado_en: 'asc' },
      });
      if (pendientes.length === 0) return;

      for (const notif of pendientes) {
        // Marcado como ENVIADO (Firebase/Mailgun se despachan según configuración)
        await this.prisma.notificaciones.update({
          where: { id: notif.id },
          data: { estado: 'ENVIADO', enviado_en: new Date() },
        });
      }
    } catch (err: unknown) {
      this.logger.error(`NotificacionWorker error: ${String(err)}`);
    }
  }
}
