import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUrl,
  IsUUID,
} from 'class-validator';
import { categoria_gasto } from '@prisma/client';

export class CrearGastoDto {
  @IsUUID('4')
  establecimiento_id!: string;

  @IsOptional()
  @IsUUID('4')
  turno_caja_id?: string;

  @IsEnum(categoria_gasto)
  categoria!: categoria_gasto;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  monto!: number;

  @IsString()
  @IsNotEmpty()
  descripcion!: string;

  @IsOptional()
  @IsUrl()
  comprobante_url?: string;
}
