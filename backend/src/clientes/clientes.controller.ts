import {
  Controller,
  Get,
  Patch,
  Put,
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
import { ClientesService } from './clientes.service';
import {
  ActualizarPerfilClienteDto,
  AgregarFavoritoDto,
} from './dto/clientes.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { NegocioId } from '../common/decorators/negocio-id.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ParseUuidPipe } from '../common/pipes/parse-uuid.pipe';
import type { AuthenticatedRequestUser } from '../common/types/jwt-payload.interface';

@Controller('clientes')
export class ClientesController {
  constructor(private readonly clientesService: ClientesService) {}

  @Get('perfil')
  async perfil(@CurrentUser() usuario: AuthenticatedRequestUser) {
    return this.clientesService.obtenerPerfilPorUsuario(usuario.sub);
  }

  @Get('me')
  async me(@CurrentUser() usuario: AuthenticatedRequestUser) {
    return this.clientesService.obtenerPerfilPorUsuario(usuario.sub);
  }

  @Patch('perfil')
  async actualizarPerfil(
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @Body() dto: ActualizarPerfilClienteDto,
  ) {
    return this.clientesService.actualizarPerfil(usuario.sub, dto);
  }

  @Put('me')
  async actualizarMe(
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @Body() dto: ActualizarPerfilClienteDto,
  ) {
    return this.clientesService.actualizarPerfil(usuario.sub, dto);
  }

  @Get('historial-atenciones')
  async historialAtenciones(
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @Query('pagina', new DefaultValuePipe(1), ParseIntPipe) pagina = 1,
    @Query('limite', new DefaultValuePipe(20), ParseIntPipe) limite = 20,
  ) {
    return this.clientesService.historialAtenciones(
      usuario.sub,
      pagina,
      Math.min(limite, 50),
    );
  }

  @Get('me/cupones')
  async misCupones(@CurrentUser() usuario: AuthenticatedRequestUser) {
    return this.clientesService.listarMisCupones(usuario.sub);
  }

  @Get('favoritos')
  async favoritos(@CurrentUser() usuario: AuthenticatedRequestUser) {
    return this.clientesService.listarFavoritos(usuario.sub);
  }

  @Post('favoritos')
  async agregarFavorito(
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @Body() dto: AgregarFavoritoDto,
  ) {
    return this.clientesService.agregarFavorito(usuario.sub, dto);
  }

  @Delete('favoritos/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async eliminarFavorito(
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @Param('id', ParseUuidPipe) id: string,
  ): Promise<void> {
    await this.clientesService.eliminarFavorito(usuario.sub, id);
  }

  @Get()
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL', 'CAJERO')
  async listarDelNegocio(
    @NegocioId() negocioId: string,
    @Query('pagina', new DefaultValuePipe(1), ParseIntPipe) pagina = 1,
    @Query('limite', new DefaultValuePipe(20), ParseIntPipe) limite = 20,
  ) {
    return this.clientesService.listarClientesNegocio(
      negocioId,
      pagina,
      Math.min(limite, 50),
    );
  }

  @Get(':id')
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL', 'CAJERO')
  async obtenerPorId(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.clientesService.obtenerClientePorId(negocioId, id);
  }
}
