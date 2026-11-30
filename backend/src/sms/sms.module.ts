import { Module } from '@nestjs/common';
import { TwilioService } from './twilio.service';
import { SmsController } from './sms.controller';

@Module({
  controllers: [SmsController],
  providers:   [TwilioService],
  exports:     [TwilioService],   // disponible para NotificacionesModule, CitasModule, etc.
})
export class SmsModule {}
