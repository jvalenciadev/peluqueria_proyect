import {
  IsString,
  IsOptional,
  IsArray,
  ValidateNested,
  IsInt,
  IsDecimal,
  Min,
  MaxLength,
  IsEnum,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ItemCompraDto {
  @IsString()
  producto_id!: string;

  @IsInt()
  @Min(1)
  cantidad!: number;

  @IsDecimal({ decimal_digits: '0,2' })
  costo_unitario!: string;
}

export class RegistrarCompraDto {
  @IsString()
  establecimiento_id!: string;

  @IsOptional()
  @IsString()
  proveedor_id?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  numero_factura?: string;

  @IsOptional()
  @IsString()
  notas?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ItemCompraDto)
  items!: ItemCompraDto[];
}

export enum TipoAjuste {
  AJUSTE_POSITIVO = 'AJUSTE_POSITIVO',
  AJUSTE_NEGATIVO = 'AJUSTE_NEGATIVO',
}

export class AjustarStockDto {
  @IsString()
  establecimiento_id!: string;

  @IsString()
  producto_id!: string;

  @IsEnum(TipoAjuste)
  tipo_movimiento!: TipoAjuste;

  @IsInt()
  @Min(1)
  cantidad!: number;

  @IsOptional()
  @IsString()
  notas?: string;
}
