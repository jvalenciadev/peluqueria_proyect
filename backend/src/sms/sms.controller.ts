import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { TwilioService } from './twilio.service';
import { EnviarSmsDto, CanalMensaje } from './dto/sms.dto';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('sms')
export class SmsController {
  constructor(private readonly twilio: TwilioService) {}

  /**
   * POST /api/v1/sms/test
   * Endpoint de prueba — solo ADMIN o SUPERADMIN.
   * Body: { to: "+59171234567", mensaje: "Hola mundo", canal: "sms" | "whatsapp" }
   */
  @Roles('ADMIN', 'SUPERADMIN')
  @Post('test')
  @HttpCode(HttpStatus.OK)
  async testEnvio(@Body() dto: EnviarSmsDto) {
    if (dto.canal === CanalMensaje.WHATSAPP) {
      return this.twilio.enviarWhatsApp(dto.to, dto.mensaje);
    }
    return this.twilio.enviarSms(dto.to, dto.mensaje);
  }
}
