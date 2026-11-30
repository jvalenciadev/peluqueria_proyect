import { IsString, IsNotEmpty, IsEnum, IsOptional } from 'class-validator';

export enum CanalMensaje {
  SMS      = 'sms',
  WHATSAPP = 'whatsapp',
  WHATSAPP_TEMPLATE = 'whatsapp_template',
}

export class EnviarSmsDto {
  /** Número destino con código de país: +591XXXXXXXX */
  @IsString()
  @IsNotEmpty()
  to!: string;

  /** Texto del mensaje (no requerido si canal = whatsapp_template) */
  @IsString()
  @IsOptional()
  mensaje?: string;

  @IsEnum(CanalMensaje)
  canal!: CanalMensaje;

  /**
   * SID del Content Template de Twilio.
   * Solo para canal = whatsapp_template.
   * Si no se pasa, usa TWILIO_WHATSAPP_TEMPLATE_SID del .env.
   */
  @IsString()
  @IsOptional()
  content_sid?: string;
}
