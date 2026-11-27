import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  ParseIntPipe,
  DefaultValuePipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { NotificacionesService } from './notificaciones.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { NegocioId } from '../common/decorators/negocio-id.decorator';
import { ParseUuidPipe } from '../common/pipes/parse-uuid.pipe';
import type { AuthenticatedRequestUser } from '../common/types/jwt-payload.interface';

@Controller('notificaciones')
export class NotificacionesController {
  constructor(private readonly svc: NotificacionesService) {}

  @Get()
  async listar(
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @NegocioId() negocioId: string,
    @Query('pagina', new DefaultValuePipe(1), ParseIntPipe) pagina: number,
    @Query('limite', new DefaultValuePipe(20), ParseIntPipe) limite: number,
  ) {
    return this.svc.listarPorUsuario(usuario.sub, negocioId, pagina, Math.min(limite, 50));
  }

  @Patch(':id/leer')
  @HttpCode(HttpStatus.NO_CONTENT)
  async marcarLeida(
    @Param('id', ParseUuidPipe) id: string,
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @NegocioId() negocioId: string,
  ): Promise<void> {
    await this.svc.marcarLeida(id, usuario.sub, negocioId);
  }

  @Patch('leer-todas')
  @HttpCode(HttpStatus.NO_CONTENT)
  async marcarTodasLeidas(
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @NegocioId() negocioId: string,
  ): Promise<void> {
    await this.svc.marcarTodasLeidas(usuario.sub, negocioId);
  }
}
