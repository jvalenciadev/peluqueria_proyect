import { IsString } from 'class-validator';

export class RefreshTokenDto {
  @IsString()
  token_refresco!: string;
}
