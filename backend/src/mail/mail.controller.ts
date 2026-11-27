import { Body, Controller, Post } from '@nestjs/common';
import { MailgunService } from './mailgun.service';
import { SendTestEmailDto } from './dto/send-test-email.dto';

@Controller('mail')
export class MailController {
  constructor(private readonly mailgunService: MailgunService) {}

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
