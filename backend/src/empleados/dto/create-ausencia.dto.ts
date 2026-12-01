import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { tipo_ausencia } from '@prisma/client';

export class CreateAusenciaDto {
  @IsOptional()
  @IsUUID('loose')
  establecimiento_id?: string;

  @IsEnum(tipo_ausencia)
  tipo_ausencia!: tipo_ausencia;

  @IsDateString()
  inicia_en!: string;

  @IsDateString()
  termina_en!: string;

  @IsOptional()
  @IsString()
  notas?: string;

  @IsOptional()
  @IsBoolean()
  esta_aprobado?: boolean = true;
}
