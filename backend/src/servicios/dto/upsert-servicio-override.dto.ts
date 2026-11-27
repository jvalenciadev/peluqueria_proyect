import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsNumber, IsOptional, Min } from 'class-validator';

export class UpsertServicioOverrideDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precio_personalizado?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(5)
  duracion_personalizada_min?: number;

  @IsOptional()
  @IsBoolean()
  esta_activo?: boolean = true;
}
