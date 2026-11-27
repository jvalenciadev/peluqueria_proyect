import {
  IsString,
  IsOptional,
  IsEnum,
  IsArray,
  IsInt,
  Min,
  Max,
  IsUrl,
} from 'class-validator';
import { tipo_media_publicacion } from '@prisma/client';

export class CrearPublicacionDto {
  @IsString()
  establecimiento_id!: string;

  @IsOptional()
  @IsString()
  empleado_id?: string;

  @IsEnum(tipo_media_publicacion)
  tipo_media!: tipo_media_publicacion;

  @IsUrl()
  url_media!: string;

  @IsOptional()
  @IsUrl()
  url_miniatura?: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  etiquetas?: string[];
}

export class CrearComentarioDto {
  @IsString()
  contenido!: string;
}

export class CrearCalificacionDto {
  @IsString()
  ticket_id!: string;

  @IsInt()
  @Min(1)
  @Max(5)
  puntuacion!: number;

  @IsOptional()
  @IsString()
  comentario?: string;
}
