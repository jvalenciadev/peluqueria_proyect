import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Length,
  MaxLength,
  Min,
} from 'class-validator';

export class CrearPlanSaasDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  codigo!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  nombre!: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precio_mensual!: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precio_anual!: number;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  moneda?: string;

  @IsInt()
  @IsPositive()
  max_establecimientos!: number;

  @IsInt()
  @IsPositive()
  max_empleados!: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  max_productos?: number;

  @IsOptional()
  @IsBoolean()
  esta_activo?: boolean;
}

export class ActualizarPlanSaasDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nombre?: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precio_mensual?: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precio_anual?: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  max_establecimientos?: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  max_empleados?: number;

  @IsOptional()
  @IsBoolean()
  esta_activo?: boolean;
}
