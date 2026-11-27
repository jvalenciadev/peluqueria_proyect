import {
  Controller,
  Get,
  Put,
  Body,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { UsuariosService } from './usuarios.service';
import { ActualizarPerfilUsuarioDto, CambiarClaveDto } from './dto/usuarios.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedRequestUser } from '../common/types/jwt-payload.interface';

@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Get('perfil')
  async perfil(@CurrentUser() usuario: AuthenticatedRequestUser) {
    return this.usuariosService.obtenerPerfil(usuario.sub);
  }

  @Put('perfil')
  async actualizarPerfil(
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @Body() dto: ActualizarPerfilUsuarioDto,
  ) {
    return this.usuariosService.actualizarPerfil(usuario.sub, dto);
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Put('cambiar-clave')
  @HttpCode(HttpStatus.NO_CONTENT)
  async cambiarClave(
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @Body() dto: CambiarClaveDto,
  ): Promise<void> {
    await this.usuariosService.cambiarClave(usuario.sub, dto);
  }
}
