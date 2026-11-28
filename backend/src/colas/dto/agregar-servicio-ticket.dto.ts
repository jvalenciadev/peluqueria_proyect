import { IsUUID } from 'class-validator';

export class AgregarServicioTicketDto {
  @IsUUID('4')
  servicio_id!: string;
}
