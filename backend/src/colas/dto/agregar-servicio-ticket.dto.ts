import { IsUUID } from 'class-validator';

export class AgregarServicioTicketDto {
  @IsUUID('loose')
  servicio_id!: string;
}
