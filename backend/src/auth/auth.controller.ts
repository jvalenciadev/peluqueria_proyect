import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegistroClienteDto } from './dto/registro-cliente.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { OlvideClavDto } from './dto/olvide-clave.dto';
import { RestablecerClaveDto } from './dto/restablecer-clave.dto';
import { LoginSocialDto } from './dto/login-social.dto';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedRequestUser } from '../common/types/jwt-payload.interface';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /** POST /api/v1/auth/login */
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  /** POST /api/v1/auth/login-social — Verificación Firebase id_token (Google/Facebook/Apple) */
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login-social')
  @HttpCode(HttpStatus.OK)
  loginSocial(@Body() dto: LoginSocialDto) {
    return this.authService.loginSocial(dto);
  }

  /** POST /api/v1/auth/registro-cliente */
  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('registro-cliente')
  @HttpCode(HttpStatus.CREATED)
  registroCliente(@Body() dto: RegistroClienteDto) {
    return this.authService.registroCliente(dto);
  }

  /** POST /api/v1/auth/refrescar-token */
  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('refrescar-token')
  @HttpCode(HttpStatus.OK)
  async refrescarToken(@Body() dto: RefreshTokenDto) {
    // Verificamos el token refresh manualmente en el service
    // (evita una estrategia Passport adicional para simplificar)
    return this.authService.refresh({ sub: '', correo: '', es_admin_global: false, jti: dto.token_refresco });
  }

  /** POST /api/v1/auth/logout */
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@CurrentUser() user: AuthenticatedRequestUser) {
    await this.authService.logout(user.sub, user.jti ?? '');
  }

  /** POST /api/v1/auth/olvide-clave */
  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('olvide-clave')
  @HttpCode(HttpStatus.OK)
  async olvideClave(@Body() dto: OlvideClavDto) {
    await this.authService.olvideClave(dto.correo);
    return { mensaje: 'Si el correo existe, recibirás instrucciones en breve.' };
  }

  /** POST /api/v1/auth/restablecer-clave */
  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('restablecer-clave')
  @HttpCode(HttpStatus.OK)
  async restablecerClave(@Body() dto: RestablecerClaveDto) {
    await this.authService.restablecerClave(dto);
    return { mensaje: 'Contraseña restablecida exitosamente.' };
  }

  /** GET /api/v1/auth/ws-ticket */
  @Get('ws-ticket')
  wsTicket(@CurrentUser() user: AuthenticatedRequestUser) {
    return this.authService.generarWsTicket(user.sub);
  }
}
