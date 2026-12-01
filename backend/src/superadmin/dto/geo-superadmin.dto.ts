import { IsString, IsNotEmpty, IsOptional, IsUUID, Length, MaxLength } from 'class-validator';

export class CrearPaisDto {
  @IsString()
  @Length(2, 2)
  codigo_iso: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  nombre: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  codigo_telefono: string;

  @IsString()
  @Length(3, 3)
  moneda_defecto: string;
}

export class ActualizarPaisDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  codigo_telefono?: string;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  moneda_defecto?: string;
}

export class CrearDepartamentoDto {
  @IsUUID('loose')
  pais_id: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  nombre: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  codigo?: string;
}

export class ActualizarDepartamentoDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  codigo?: string;
}

export class CrearCiudadDto {
  @IsUUID('loose')
  departamento_id: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre: string;
}

export class ActualizarCiudadDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre: string;
}
