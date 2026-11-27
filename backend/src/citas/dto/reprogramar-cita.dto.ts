import { IsDateString, IsOptional, IsString } from 'class-validator';

export class ReprogramarCitaDto {
  @IsDateString()
  inicio_programado!: string;

  @IsDateString()
  fin_programado!: string;

  @IsOptional()
  @IsString()
  notas?: string;
}
