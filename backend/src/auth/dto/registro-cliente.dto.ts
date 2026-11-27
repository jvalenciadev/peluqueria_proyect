import {
  IsEmail,
  IsOptional,
  IsString,
  MinLength,
  Matches,
} from 'class-validator';

export class RegistroClienteDto {
  @IsEmail({}, { message: 'Correo electrónico inválido' })
  correo!: string;

  @IsString()
  @MinLength(8, { message: 'La clave debe tener mínimo 8 caracteres' })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
    message: 'La clave debe tener mayúsculas, minúsculas y números',
  })
  clave!: string;

  @IsString()
  @MinLength(2)
  nombre_completo!: string;

  @IsOptional()
  @IsString()
  telefono?: string;
}
