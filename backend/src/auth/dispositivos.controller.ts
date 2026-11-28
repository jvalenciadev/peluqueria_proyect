import {
  Controller,
  Post,
  Delete,
  Body,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { plataforma_dispositivo } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedRequestUser } from '../common/types/jwt-payload.interface';

export class RegistrarDispositivoDto {
  @IsString()
  @IsNotEmpty()
  token_push!: string;

  @IsEnum(plataforma_dispositivo)
  plataforma!: plataforma_dispositivo;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  modelo_dispositivo?: string;
}

export class RemoverDispositivoDto {
  @IsString()
  @IsNotEmpty()
  token_push!: string;
}

@Controller('dispositivos')
export class DispositivosController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('registrar-token')
  async registrar(
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @Body() dto: RegistrarDispositivoDto,
  ) {
    return this.prisma.dispositivos_usuario.upsert({
      where: { token_push: dto.token_push },
      update: {
        usuario_id: usuario.sub,
        plataforma: dto.plataforma,
        modelo_dispositivo: dto.modelo_dispositivo ?? null,
        esta_activo: true,
        ultimo_uso_en: new Date(),
      },
      create: {
        usuario_id: usuario.sub,
        token_push: dto.token_push,
        plataforma: dto.plataforma,
        modelo_dispositivo: dto.modelo_dispositivo ?? null,
      },
    });
  }

  @Delete('remover-token')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remover(
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @Body() dto: RemoverDispositivoDto,
  ): Promise<void> {
    await this.prisma.dispositivos_usuario.updateMany({
      where: { usuario_id: usuario.sub, token_push: dto.token_push },
      data: { esta_activo: false },
    });
  }
}
