import { IsString, IsOptional, IsDecimal, MaxLength } from 'class-validator';

export class AbrirCajaDto {
  @IsString()
  establecimiento_id!: string;

  @IsDecimal({ decimal_digits: '0,2' })
  monto_apertura!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;
}
