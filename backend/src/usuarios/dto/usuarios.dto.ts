import { IsString, IsOptional, MinLength, MaxLength, IsPhoneNumber } from 'class-validator';

export class ActualizarPerfilUsuarioDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  nombre_completo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  telefono?: string;
}

export class CambiarClaveDto {
  @IsString()
  @MinLength(8)
  clave_actual: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  clave_nueva: string;
}
