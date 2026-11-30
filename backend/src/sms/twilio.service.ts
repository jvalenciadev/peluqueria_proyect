import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Twilio from 'twilio';

export interface SmsResult {
  sid: string;
  estado: string;
  destinatario: string;
}

@Injectable()
export class TwilioService {
  private readonly logger = new Logger(TwilioService.name);
  private readonly client: Twilio.Twilio | null = null;
  private readonly fromNumber: string;
  private readonly whatsappNumber: string;

  constructor(private readonly config: ConfigService) {
    const accountSid = this.config.get<string>('twilio.accountSid') ?? '';
    const authToken  = this.config.get<string>('twilio.authToken')  ?? '';
    this.fromNumber      = this.config.get<string>('twilio.fromNumber')      ?? '';
    this.whatsappNumber  = this.config.get<string>('twilio.whatsappNumber')  ?? '';

    if (accountSid && authToken) {
      this.client = Twilio(accountSid, authToken);
      this.logger.log('Twilio client inicializado correctamente');
    } else {
      this.logger.warn('Twilio credentials incompletas — SMS/WhatsApp deshabilitado');
    }
  }

  /**
   * Envía un SMS a un número de teléfono.
   * @param to Número destino con código de país, ej: +59171234567
   */
  async enviarSms(to: string, mensaje: string): Promise<SmsResult> {
    if (!this.client) throw new Error('Twilio no está configurado');
    if (!this.fromNumber) throw new Error('TWILIO_FROM_NUMBER no configurado');

    const msg = await this.client.messages.create({
      body: mensaje,
      from: this.fromNumber,
      to,
    });

    this.logger.log(`SMS enviado a ${to} — SID: ${msg.sid}`);
    return { sid: msg.sid, estado: msg.status, destinatario: to };
  }

  /**
   * Envía un mensaje de WhatsApp usando el Sandbox de Twilio.
   * El número destino debe haber enviado "join <sandbox-code>" al sandbox primero.
   * @param to Número destino con código de país, ej: +59171234567
   */
  async enviarWhatsApp(to: string, mensaje: string): Promise<SmsResult> {
    if (!this.client) throw new Error('Twilio no está configurado');
    if (!this.whatsappNumber) throw new Error('TWILIO_WHATSAPP_NUMBER no configurado');

    const msg = await this.client.messages.create({
      body: mensaje,
      from: `whatsapp:${this.whatsappNumber}`,
      to: `whatsapp:${to}`,
    });

    this.logger.log(`WhatsApp enviado a ${to} — SID: ${msg.sid}`);
    return { sid: msg.sid, estado: msg.status, destinatario: to };
  }
}
