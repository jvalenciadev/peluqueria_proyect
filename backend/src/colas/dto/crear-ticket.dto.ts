import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { modo_asignacion, origen_ticket } from '@prisma/client';

export class CrearTicketDto {
  @IsUUID('loose')
  establecimiento_id!: string;

  @IsUUID('loose')
  empleado_id!: string;

  @IsOptional()
  @IsUUID('loose')
  cliente_id?: string;

  @IsOptional()
  @IsUUID('loose')
  cita_id?: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Debe seleccionar al menos un servicio' })
  @IsUUID('loose', { each: true })
  servicio_ids!: string[];

  @IsOptional()
  @IsEnum(origen_ticket)
  origen?: origen_ticket = origen_ticket.PRESENCIAL;

  @IsOptional()
  @IsEnum(modo_asignacion)
  modo_asignacion?: modo_asignacion = modo_asignacion.MANUAL;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10)
  nivel_prioridad?: number = 0;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  nombre_invitado?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  telefono_invitado?: string;
}

