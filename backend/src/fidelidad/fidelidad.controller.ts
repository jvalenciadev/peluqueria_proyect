import { Controller, Get, Post, Put, Body, Param } from '@nestjs/common';
import { FidelidadService } from './fidelidad.service';
import { CrearReglaFidelidadDto, EmitirCuponDto } from './dto/fidelidad.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { NegocioId } from '../common/decorators/negocio-id.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ParseUuidPipe } from '../common/pipes/parse-uuid.pipe';
import type { AuthenticatedRequestUser } from '../common/types/jwt-payload.interface';

@Controller('fidelidad')
export class FidelidadController {
  constructor(private readonly fidelidadService: FidelidadService) {}

  @Get('reglas')
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL')
  async listarReglas(@NegocioId() negocioId: string) {
    return this.fidelidadService.listarReglas(negocioId);
  }

  @Post('reglas')
  @Roles('DUENO', 'ADMIN')
  async crearRegla(
    @NegocioId() negocioId: string,
    @Body() dto: CrearReglaFidelidadDto,
  ) {
    return this.fidelidadService.crearRegla(negocioId, dto);
  }

  @Post('cupones')
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL')
  async emitirCupon(
    @NegocioId() negocioId: string,
    @Body() dto: EmitirCuponDto,
  ) {
    return this.fidelidadService.emitirCupon(negocioId, dto);
  }

  @Get('mis-cupones')
  async misCupones(@CurrentUser() usuario: AuthenticatedRequestUser) {
    return this.fidelidadService.listarMisCupones(usuario.sub);
  }

  @Get('cupones/validar/:codigo')
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL', 'CAJERO')
  async validar(
    @NegocioId() negocioId: string,
    @Param('codigo') codigo: string,
  ) {
    return this.fidelidadService.validarCupon(negocioId, codigo);
  }

  @Put('reglas/:id')
  @Roles('DUENO', 'ADMIN')
  async actualizarRegla(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Body() dto: CrearReglaFidelidadDto,
  ) {
    return this.fidelidadService.actualizarRegla(negocioId, id, dto);
  }

  @Get('reembolsos-pendientes')
  @Roles('SUPERADMIN')
  async reembolsosPendientes() {
    return this.fidelidadService.listarReembolsosPendientes();
  }

  @Post('reembolsos/:id/marcar-pagado')
  @Roles('SUPERADMIN')
  async marcarReembolsoPagado(@Param('id', ParseUuidPipe) id: string) {
    return this.fidelidadService.marcarReembolsoPagado(id);
  }
}
