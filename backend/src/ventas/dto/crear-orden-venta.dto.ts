import {
  IsString,
  IsOptional,
  IsArray,
  ValidateNested,
  IsEnum,
  IsInt,
  IsDecimal,
  Min,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum TipoItemVenta {
  SERVICIO = 'SERVICIO',
  PRODUCTO = 'PRODUCTO',
}

export class DetalleItemDto {
  @IsEnum(TipoItemVenta)
  tipo_item!: TipoItemVenta;

  @IsOptional()
  @IsString()
  servicio_id?: string;

  @IsOptional()
  @IsString()
  producto_id?: string;

  @IsOptional()
  @IsString()
  empleado_id?: string;

  @IsInt()
  @Min(1)
  cantidad!: number;

  @IsDecimal({ decimal_digits: '0,2' })
  precio_unitario!: string;
}

export class CrearOrdenVentaDto {
  @IsString()
  establecimiento_id!: string;

  @IsOptional()
  @IsString()
  turno_caja_id?: string;

  @IsOptional()
  @IsString()
  ticket_id?: string;

  @IsOptional()
  @IsString()
  cliente_id?: string;

  @IsOptional()
  @IsString()
  cupon_id?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DetalleItemDto)
  items!: DetalleItemDto[];

  @IsOptional()
  @IsString()
  @MaxLength(255)
  numero_comprobante?: string;
}
