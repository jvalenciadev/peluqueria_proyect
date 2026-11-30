import { IsEnum, IsString, IsNotEmpty } from 'class-validator';

export enum ProveedorSocial {
  GOOGLE = 'google',
  FACEBOOK = 'facebook',
  APPLE = 'apple',
}

export class LoginSocialDto {
  @IsEnum(ProveedorSocial, { message: 'provider debe ser google | facebook | apple' })
  provider!: ProveedorSocial;

  /**
   * ID Token emitido por el proveedor social (Google: Firebase id_token).
   * El backend lo verifica con Firebase Admin SDK — NUNCA se confía en el payload crudo.
   */
  @IsString()
  @IsNotEmpty()
  id_token!: string;
}
