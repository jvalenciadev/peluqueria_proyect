import { IsString, MinLength, Matches } from 'class-validator';

export class RestablecerClaveDto {
  @IsString()
  token_recuperacion!: string;

  @IsString()
  @MinLength(8, { message: 'La clave debe tener mínimo 8 caracteres' })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
    message: 'La clave debe tener mayúsculas, minúsculas y números',
  })
  nueva_clave!: string;
}
