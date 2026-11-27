import { Body, Controller, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { MailgunService } from './mailgun.service';
import { SendTestEmailDto } from './dto/send-test-email.dto';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('mail')
@Roles('SUPERADMIN', 'DUENO', 'ADMIN')
export class MailController {
  constructor(private readonly mailgunService: MailgunService) {}

  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @Post('test')
  async sendTest(@Body() dto: SendTestEmailDto) {
    const result = await this.mailgunService.sendEmail({
      to: dto.to,
      subject: dto.subject,
      text: dto.text,
      html: dto.html,
    });

    return {
      exito: true,
      mensaje: 'Correo encolado en Mailgun',
      datos: result,
    };
  }
}
