import {
  IsDateString,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CrearCitaDto {
  @IsUUID('loose')
  establecimiento_id!: string;

  @IsUUID('loose')
  empleado_id!: string;

  @IsOptional()
  @IsUUID('loose')
  cliente_id?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  nombre_invitado?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  telefono_invitado?: string;

  @IsDateString()
  inicio_programado!: string;

  @IsDateString()
  fin_programado!: string;

  @IsOptional()
  @IsString()
  notas?: string;
}
