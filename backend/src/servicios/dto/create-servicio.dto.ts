import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateServicioDto {
  @IsUUID('loose')
  categoria_id!: string;

  @IsString()
  @MaxLength(120)
  nombre!: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precio_base!: number;

  @Type(() => Number)
  @IsInt()
  @Min(5)
  duracion_base_min!: number;

  @IsOptional()
  @IsUrl()
  url_imagen?: string;

  @IsOptional()
  @IsBoolean()
  esta_activo?: boolean = true;
}
