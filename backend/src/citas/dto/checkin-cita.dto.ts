import { ArrayMinSize, IsArray, IsUUID } from 'class-validator';

export class CheckinCitaDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('all', { each: true })
  servicio_ids!: string[];
}
