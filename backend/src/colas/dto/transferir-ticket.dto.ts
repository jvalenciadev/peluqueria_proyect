import { IsOptional, IsString, IsUUID } from 'class-validator';

export class TransferirTicketDto {
  @IsUUID('loose')
  nuevo_empleado_id!: string;

  @IsOptional()
  @IsString()
  motivo?: string;
}
