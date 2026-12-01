import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateEstablecimientoDto {
  @IsString()
  @MaxLength(150)
  nombre!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Matches(/^[a-z0-9-]+$/, {
    message: 'El slug solo puede contener minúsculas, números y guiones',
  })
  slug?: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsString()
  @MaxLength(255)
  direccion!: string;

  @IsUUID('loose')
  ciudad_id!: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  codigo_postal?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitud!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitud!: number;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  zona_horaria?: string = 'America/La_Paz';

  @IsString()
  @MaxLength(30)
  telefono!: string;

  @IsOptional()
  @IsEmail()
  correo?: string;

  @IsOptional()
  @IsBoolean()
  permite_multiples_servicios?: boolean = true;

  @IsOptional()
  @IsBoolean()
  asignacion_automatica_activa?: boolean = true;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1440)
  ventana_cancelacion_min?: number = 15;
}
