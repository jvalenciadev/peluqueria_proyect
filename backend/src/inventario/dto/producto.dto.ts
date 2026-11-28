import {
  IsString,
  IsOptional,
  IsBoolean,
  IsDecimal,
  MaxLength,
} from 'class-validator';

export class CrearCategoriaProductoDto {
  @IsString()
  @MaxLength(100)
  nombre!: string;

  @IsOptional()
  @IsString()
  descripcion?: string;
}

export class ActualizarCategoriaProductoDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nombre?: string;

  @IsOptional()
  @IsString()
  descripcion?: string;
}

export class CrearProductoDto {
  @IsString()
  categoria_id!: string;

  @IsString()
  @MaxLength(150)
  nombre!: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  sku?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  codigo_barras?: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsDecimal({ decimal_digits: '0,2' })
  precio_costo!: string;

  @IsDecimal({ decimal_digits: '0,2' })
  precio_venta!: string;

  @IsOptional()
  @IsBoolean()
  controla_stock?: boolean;
}

export class ActualizarProductoDto {
  @IsOptional()
  @IsString()
  categoria_id?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  sku?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  codigo_barras?: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsOptional()
  @IsDecimal({ decimal_digits: '0,2' })
  precio_costo?: string;

  @IsOptional()
  @IsDecimal({ decimal_digits: '0,2' })
  precio_venta?: string;

  @IsOptional()
  @IsBoolean()
  controla_stock?: boolean;

  @IsOptional()
  @IsBoolean()
  esta_activo?: boolean;
}
