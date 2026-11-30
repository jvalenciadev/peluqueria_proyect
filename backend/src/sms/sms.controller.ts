import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { TwilioService } from './twilio.service';
import { EnviarSmsDto, CanalMensaje } from './dto/sms.dto';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('sms')
export class SmsController {
  constructor(private readonly twilio: TwilioService) {}

  /**
   * POST /api/v1/sms/test
   * Prueba de envío — solo ADMIN o SUPERADMIN.
   *
   * Ejemplos de body:
   *
   * SMS:
   *   { "to": "+59171234567", "mensaje": "Hola!", "canal": "sms" }
   *
   * WhatsApp texto libre (sandbox):
   *   { "to": "+59162505068", "mensaje": "Hola!", "canal": "whatsapp" }
   *
   * WhatsApp template aprobado:
   *   { "to": "+59162505068", "canal": "whatsapp_template", "content_sid": "HXa9d0fd..." }
   *   o sin content_sid para usar el del .env (TWILIO_WHATSAPP_TEMPLATE_SID)
   */
  @Roles('ADMIN', 'SUPERADMIN')
  @Post('test')
  @HttpCode(HttpStatus.OK)
  async testEnvio(@Body() dto: EnviarSmsDto) {
    switch (dto.canal) {
      case CanalMensaje.WHATSAPP_TEMPLATE:
        return this.twilio.enviarWhatsAppTemplate(dto.to, dto.content_sid);
      case CanalMensaje.WHATSAPP:
        return this.twilio.enviarWhatsApp(dto.to, dto.mensaje ?? '');
      default:
        return this.twilio.enviarSms(dto.to, dto.mensaje ?? '');
    }
  }
}
