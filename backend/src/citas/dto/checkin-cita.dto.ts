import { ArrayMinSize, IsArray, IsUUID } from 'class-validator';

export class CheckinCitaDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('loose', { each: true })
  servicio_ids!: string[];
}
