import { IsString, IsEnum } from 'class-validator';
import { ciclo_facturacion } from '@prisma/client';

export class CambiarPlanDto {
  @IsString()
  plan_id!: string;

  @IsEnum(ciclo_facturacion)
  ciclo_facturacion!: ciclo_facturacion;
}
