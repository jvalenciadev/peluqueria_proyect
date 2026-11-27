import {
  IsString,
  IsOptional,
  IsDecimal,
  IsArray,
  IsDateString,
  MaxLength,
  IsEnum,
} from 'class-validator';
import { tipo_pago_cliente } from '@prisma/client';

export class UpsertReglaComisionDto {
  @IsDecimal({ decimal_digits: '0,2' })
  porcentaje_servicio!: string;

  @IsDecimal({ decimal_digits: '0,2' })
  porcentaje_producto!: string;
}

export class LiquidarComisionesDto {
  @IsString()
  establecimiento_id!: string;

  @IsString()
  empleado_id!: string;

  @IsDateString()
  periodo_inicio!: string;

  @IsDateString()
  periodo_fin!: string;

  @IsEnum(tipo_pago_cliente)
  tipo_pago!: tipo_pago_cliente;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  referencia_pago?: string;

  @IsOptional()
  @IsString()
  observaciones?: string;

  @IsArray()
  @IsString({ each: true })
  comision_ids!: string[];
}
