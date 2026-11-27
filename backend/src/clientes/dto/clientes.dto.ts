import { IsString, IsOptional, MaxLength } from 'class-validator';

export class ActualizarPerfilClienteDto {
  @IsOptional()
  @IsString()
  @MaxLength(10)
  idioma_preferido?: string;

  @IsOptional()
  @IsString()
  ciudad_defecto_id?: string;
}

export class AgregarFavoritoDto {
  @IsOptional()
  @IsString()
  establecimiento_id?: string;

  @IsOptional()
  @IsString()
  empleado_id?: string;
}
