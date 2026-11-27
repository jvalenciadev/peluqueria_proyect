import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  Query,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { CajaService } from './caja.service';
import { AbrirCajaDto } from './dto/abrir-caja.dto';
import { CerrarCajaDto } from './dto/cerrar-caja.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { NegocioId } from '../common/decorators/negocio-id.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ParseUuidPipe } from '../common/pipes/parse-uuid.pipe';
import type { AuthenticatedRequestUser } from '../common/types/jwt-payload.interface';

@Controller('caja')
@Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL', 'CAJERO')
export class CajaController {
  constructor(private readonly cajaService: CajaService) {}

  @Post('apertura')
  async abrir(
    @NegocioId() negocioId: string,
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @Body() dto: AbrirCajaDto,
  ) {
    return this.cajaService.abrirCaja(negocioId, usuario.sub, dto);
  }

  @Patch(':id/cierre')
  async cerrar(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) turnoId: string,
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @Body() dto: CerrarCajaDto,
  ) {
    return this.cajaService.cerrarCaja(negocioId, turnoId, usuario.sub, dto);
  }

  @Get('actual')
  async actual(
    @NegocioId() negocioId: string,
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @Query('establecimiento_id', ParseUuidPipe) establecimientoId: string,
  ) {
    return this.cajaService.obtenerTurnoActual(negocioId, establecimientoId, usuario.sub);
  }

  @Get('turnos')
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL', 'CONTADOR')
  async listar(
    @NegocioId() negocioId: string,
    @Query('establecimiento_id') establecimientoId?: string,
    @Query('pagina', new DefaultValuePipe(1), ParseIntPipe) pagina = 1,
    @Query('limite', new DefaultValuePipe(20), ParseIntPipe) limite = 20,
  ) {
    return this.cajaService.listarTurnos(
      negocioId,
      establecimientoId,
      pagina,
      Math.min(limite, 50),
    );
  }
}
