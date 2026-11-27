import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import FormData from 'form-data';
import Mailgun from 'mailgun.js';
import type { MailgunMessageData, MessagesSendResult } from 'mailgun.js/definitions';
import type { MailgunConfig } from '../config/mailgun.config';

export interface SendEmailInput {
  /** Acepta un string único o un array de destinatarios */
  to: string | string[];
  subject: string;
  text: string;
  html?: string;
}

@Injectable()
export class MailgunService {
  private readonly logger = new Logger(MailgunService.name);
  private readonly domain: string;
  private readonly from: string;
  private readonly client: ReturnType<Mailgun['client']>;

  constructor(private readonly configService: ConfigService) {
    const mailgunCfg = this.configService.getOrThrow<MailgunConfig>('mailgun');

    this.domain = mailgunCfg.domain;
    this.from = mailgunCfg.from;

    const mailgun = new Mailgun(FormData);
    this.client = mailgun.client({
      username: 'api',
      key: mailgunCfg.apiKey,
      url: mailgunCfg.url,
    });
  }

  /**
   * Envía un correo transaccional mediante Mailgun leyendo credenciales de .env.
   */
  async sendEmail(input: SendEmailInput): Promise<MessagesSendResult> {
    const payload: MailgunMessageData = {
      from: this.from,
      to: input.to,
      subject: input.subject,
      text: input.text,
      ...(input.html ? { html: input.html } : {}),
    };

    try {
      const result = await this.client.messages.create(this.domain, payload);
      this.logger.log(`Email enviado via Mailgun (id=${result.id ?? 'N/A'})`);
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error desconocido al enviar email';
      this.logger.error(`Fallo enviando email con Mailgun: ${message}`);
      throw new InternalServerErrorException('No se pudo enviar el correo electrónico');
    }
  }
}
