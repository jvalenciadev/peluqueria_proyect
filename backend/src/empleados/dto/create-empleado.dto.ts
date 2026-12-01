import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { estado_laboral } from '@prisma/client';

export class CreateEmpleadoDto {
  @IsOptional()
  @IsUUID('loose')
  usuario_id?: string;

  @IsString()
  @MaxLength(100)
  nombres!: string;

  @IsString()
  @MaxLength(100)
  apellidos!: string;

  @IsString()
  @MaxLength(120)
  nombre_publico!: string;

  @IsOptional()
  @IsUrl()
  url_foto?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  especialidad?: string;

  @IsOptional()
  @IsString()
  biografia?: string;

  @IsOptional()
  @IsEnum(estado_laboral)
  estado_laboral?: estado_laboral = estado_laboral.ACTIVO;

  @IsOptional()
  @IsDateString()
  fecha_contratacion?: string;

  @IsOptional()
  @IsBoolean()
  disponible_para_cola?: boolean = true;

  @IsOptional()
  @IsArray()
  @IsUUID('loose', { each: true })
  establecimiento_ids?: string[];
}
