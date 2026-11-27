import {
  IsString,
  IsOptional,
  IsInt,
  IsDecimal,
  IsBoolean,
  Min,
  MaxLength,
} from 'class-validator';

export class CrearReglaFidelidadDto {
  @IsString()
  @MaxLength(150)
  nombre!: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsInt()
  @Min(1)
  servicios_requeridos!: number;

  @IsDecimal({ decimal_digits: '0,2' })
  porcentaje_descuento!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  dias_vigencia?: number;

  @IsOptional()
  @IsBoolean()
  aplica_cualquier_estab?: boolean;
}

export class EmitirCuponDto {
  @IsString()
  cliente_id!: string;

  @IsOptional()
  @IsString()
  regla_id?: string;

  @IsDecimal({ decimal_digits: '0,2' })
  porcentaje_descuento!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  dias_vigencia?: number;
}
