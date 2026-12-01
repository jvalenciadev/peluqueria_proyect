import { Module } from '@nestjs/common';
import { PrismaModule } from '../common/prisma/prisma.module';
import { RedisModule } from '../common/redis/redis.module';
import { MailModule } from '../mail/mail.module';
import { SmsModule } from '../sms/sms.module';
import { OutboxWorker } from './outbox.worker';
import { LimpiezaWorker } from './limpieza.worker';
import { NotificacionWorker } from './notificacion.worker';
import { PagoWorker } from './pago.worker';
import { ReporteWorker } from './reporte.worker';

@Module({
  imports: [PrismaModule, RedisModule, MailModule, SmsModule],
  providers: [
    OutboxWorker,
    LimpiezaWorker,
    NotificacionWorker,
    PagoWorker,
    ReporteWorker,
  ],
})
export class WorkersModule {}
