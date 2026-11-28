import {
  IsString,
  IsOptional,
  IsArray,
  IsBoolean,
  MaxLength,
} from 'class-validator';

export class CrearRolDto {
  @IsString()
  @MaxLength(50)
  codigo!: string;

  @IsString()
  @MaxLength(100)
  nombre!: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permiso_ids?: string[];
}

export class ActualizarRolDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nombre?: string;

  @IsOptional()
  @IsString()
  descripcion?: string;
}

export class AsignarPermisosRolDto {
  @IsArray()
  @IsString({ each: true })
  permiso_ids!: string[];
}

export class AsignarMiembroDto {
  @IsString()
  usuario_id!: string;

  @IsString()
  rol_id!: string;

  @IsOptional()
  @IsString()
  establecimiento_id?: string;
}

export class ActualizarMiembroDto {
  @IsOptional()
  @IsString()
  rol_id?: string;

  @IsOptional()
  @IsString()
  establecimiento_id?: string;

  @IsOptional()
  @IsBoolean()
  esta_activo?: boolean;
}
