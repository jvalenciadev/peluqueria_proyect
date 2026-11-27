import { IsString, IsOptional, IsDecimal, MaxLength } from 'class-validator';

export class CerrarCajaDto {
  @IsDecimal({ decimal_digits: '0,2' })
  monto_cierre_real!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;
}
