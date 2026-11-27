import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'Correo electrónico inválido' })
  correo!: string;

  @IsString()
  @MinLength(8, { message: 'La clave debe tener mínimo 8 caracteres' })
  clave!: string;
}
