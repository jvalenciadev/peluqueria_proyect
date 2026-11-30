import { IsString, IsPhoneNumber, IsNotEmpty, IsEnum } from 'class-validator';

export enum CanalMensaje {
  SMS       = 'sms',
  WHATSAPP  = 'whatsapp',
}

export class EnviarSmsDto {
  /** Número de teléfono destino con código de país: +591XXXXXXXX */
  @IsString()
  @IsNotEmpty()
  to!: string;

  @IsString()
  @IsNotEmpty()
  mensaje!: string;

  @IsEnum(CanalMensaje)
  canal!: CanalMensaje;
}
