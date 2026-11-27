import { IsEmail } from 'class-validator';

export class OlvideClavDto {
  @IsEmail({}, { message: 'Correo electrónico inválido' })
  correo!: string;
}
