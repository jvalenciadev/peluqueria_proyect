import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class CreateHorarioDto {
  @IsUUID('loose')
  establecimiento_id!: string;

  /** 0 = Domingo, 1 = Lunes ... 6 = Sábado */
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(6)
  dia_semana!: number;

  /** Formato HH:mm (ej: "09:00") */
  @IsString()
  @Matches(/^\d{2}:\d{2}$/, { message: 'hora_inicio debe tener formato HH:mm' })
  hora_inicio!: string;

  /** Formato HH:mm (ej: "13:00") */
  @IsString()
  @Matches(/^\d{2}:\d{2}$/, { message: 'hora_fin debe tener formato HH:mm' })
  hora_fin!: string;

  @IsOptional()
  @IsBoolean()
  es_descanso?: boolean = false;

  @IsOptional()
  @IsDateString()
  vigente_desde?: string;

  @IsOptional()
  @IsDateString()
  vigente_hasta?: string;
}
