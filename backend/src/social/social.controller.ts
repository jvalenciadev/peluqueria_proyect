import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  DefaultValuePipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { SocialService } from './social.service';
import { StorageService, SolicitarUrlSubidaDto } from './storage.service';
import {
  CrearPublicacionDto,
  CrearComentarioDto,
  CrearCalificacionDto,
} from './dto/social.dto';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { NegocioId } from '../common/decorators/negocio-id.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ParseUuidPipe } from '../common/pipes/parse-uuid.pipe';
import type { AuthenticatedRequestUser } from '../common/types/jwt-payload.interface';

@Controller('social')
export class SocialController {
  constructor(
    private readonly socialService: SocialService,
    private readonly storageService: StorageService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 40, ttl: 60_000 } })
  @Get('feed')
  async feed(
    @Query('establecimiento_id') establecimientoId?: string,
    @Query('pagina', new DefaultValuePipe(1), ParseIntPipe) pagina = 1,
    @Query('limite', new DefaultValuePipe(20), ParseIntPipe) limite = 20,
  ) {
    return this.socialService.feedPublico(
      establecimientoId,
      pagina,
      Math.min(limite, 50),
    );
  }

  @Post('publicaciones')
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL', 'EMPLEADO')
  async crearPublicacion(
    @NegocioId() negocioId: string,
    @Body() dto: CrearPublicacionDto,
  ) {
    return this.socialService.crearPublicacion(negocioId, dto);
  }

  @Post('publicaciones/:id/like')
  async toggleLike(
    @Param('id', ParseUuidPipe) id: string,
    @CurrentUser() usuario: AuthenticatedRequestUser,
  ) {
    return this.socialService.toggleLike(id, usuario.sub);
  }

  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @Post('publicaciones/:id/comentarios')
  async comentar(
    @Param('id', ParseUuidPipe) id: string,
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @Body() dto: CrearComentarioDto,
  ) {
    return this.socialService.comentar(id, usuario.sub, dto);
  }

  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @Post('calificaciones')
  async calificar(
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @Body() dto: CrearCalificacionDto,
  ) {
    return this.socialService.crearCalificacion(usuario.sub, dto);
  }

  @Public()
  @Get('establecimientos/:id/calificaciones')
  async calificaciones(@Param('id', ParseUuidPipe) establecimientoId: string) {
    return this.socialService.listarCalificacionesEstablecimiento(establecimientoId);
  }

  @Post('publicaciones/subir-url')
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL', 'EMPLEADO')
  solicitarUrlSubida(
    @NegocioId() negocioId: string,
    @Body() dto: SolicitarUrlSubidaDto,
  ) {
    return this.storageService.generarPresignedUrl(negocioId, dto);
  }

  @Delete('publicaciones/:id')
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL', 'EMPLEADO')
  @HttpCode(HttpStatus.NO_CONTENT)
  async eliminarPublicacion(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ): Promise<void> {
    await this.socialService.eliminarPublicacion(negocioId, id);
  }

  @Public()
  @Get('publicaciones/:id/comentarios')
  async listarComentarios(
    @Param('id', ParseUuidPipe) id: string,
    @Query('pagina', new DefaultValuePipe(1), ParseIntPipe) pagina = 1,
    @Query('limite', new DefaultValuePipe(20), ParseIntPipe) limite = 20,
  ) {
    return this.socialService.listarComentarios(id, pagina, Math.min(limite, 50));
  }

  @Delete('comentarios/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async eliminarComentario(
    @Param('id', ParseUuidPipe) id: string,
    @CurrentUser() usuario: AuthenticatedRequestUser,
  ): Promise<void> {
    await this.socialService.eliminarComentario(id, usuario.sub);
  }

  @Post('establecimientos/:id/seguir')
  async seguirEstablecimiento(
    @Param('id', ParseUuidPipe) establecimientoId: string,
    @CurrentUser() usuario: AuthenticatedRequestUser,
  ) {
    return this.socialService.toggleSeguirEstablecimiento(usuario.sub, establecimientoId);
  }

  @Public()
  @Get('establecimientos/:id/seguidores')
  async listarSeguidores(@Param('id', ParseUuidPipe) establecimientoId: string) {
    return this.socialService.listarSeguidoresEstablecimiento(establecimientoId);
  }
}
