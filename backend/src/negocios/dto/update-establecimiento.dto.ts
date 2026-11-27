import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateEstablecimientoDto } from './create-establecimiento.dto';

export class UpdateEstablecimientoDto extends PartialType(
  CreateEstablecimientoDto,
) {
  @IsOptional()
  @IsBoolean()
  esta_activo?: boolean;
}
