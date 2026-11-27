import { IsOptional, IsString } from 'class-validator';

export class CancelarTicketDto {
  @IsOptional()
  @IsString()
  motivo?: string;
}
