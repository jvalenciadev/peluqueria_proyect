import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  MaxLength,
  IsArray,
  IsUUID,
} from 'class-validator';
import { canal_notificacion } from '@prisma/client';

export class DifusionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  titulo: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  mensaje: string;

  @IsOptional()
  @IsEnum(canal_notificacion)
  canal?: canal_notificacion;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  usuario_ids?: string[];
}
