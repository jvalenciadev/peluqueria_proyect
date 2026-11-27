import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class CursorPaginationDto {
  @IsOptional()
  @IsString()
  cursor?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limite: number = 20;
}

export interface PaginacionMeta {
  cursor_siguiente: string | null;
  hay_mas: boolean;
  limite: number;
  total_registros?: number;
}

export interface PaginatedResponseDto<T> {
  exito: true;
  codigo: number;
  datos: T[];
  paginacion: PaginacionMeta;
}
