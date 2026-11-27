import {
  IsString,
  IsNumber,
  IsPositive,
  IsOptional,
  IsEnum,
  MaxLength,
  Length,
} from 'class-validator';
import { tipo_pago_cliente } from '@prisma/client';

export class RegistrarPagoOrdenDto {
  @IsEnum(tipo_pago_cliente)
  tipo_pago: tipo_pago_cliente;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  monto: number;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  moneda?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  referencia_externa?: string;
}
