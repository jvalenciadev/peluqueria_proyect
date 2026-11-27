import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { RedisService } from '../common/redis/redis.service';

const INTERVALO_MS = 2_000;
const LOTE_SIZE = 10;

@Injectable()
export class OutboxWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OutboxWorker.name);
  private intervalo: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  onModuleInit(): void {
    this.intervalo = setInterval(() => void this.procesarLote(), INTERVALO_MS);
    this.logger.log('OutboxWorker iniciado — polling cada 2s');
  }

  onModuleDestroy(): void {
    if (this.intervalo) clearInterval(this.intervalo);
    this.logger.log('OutboxWorker detenido');
  }

  private async procesarLote(): Promise<void> {
    // Sin RLS — worker de sistema con acceso directo
    const eventos = await this.prisma.eventos_outbox.findMany({
      where: { estado: 'PENDIENTE' },
      orderBy: { secuencia: 'asc' },
      take: LOTE_SIZE,
    });

    if (eventos.length === 0) return;

    for (const evento of eventos) {
      try {
        const payload = JSON.stringify({
          tipo: evento.tipo_evento,
          datos: evento.payload,
          negocio_id: evento.negocio_id,
          secuencia: evento.secuencia.toString(),
          creado_en: evento.creado_en,
        });

        await this.redis.publish(evento.canal_redis, payload);

        await this.prisma.eventos_outbox.update({
          where: { id: evento.id },
          data: {
            estado: 'PROCESADO',
            procesado_en: new Date(),
          },
        });
      } catch (err: unknown) {
        const mensaje = err instanceof Error ? err.message : String(err);
        this.logger.error(`Outbox evento ${evento.id} falló: ${mensaje}`);

        await this.prisma.eventos_outbox.update({
          where: { id: evento.id },
          data: {
            estado: 'FALLIDO',
            reintentos: { increment: 1 },
            ultimo_error: mensaje,
          },
        });
      }
    }
  }
}
