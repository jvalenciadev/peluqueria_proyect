import {
  Controller,
  Get,
  Put,
  Post,
  Body,
  Param,
  Query,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { ComisionesService } from './comisiones.service';
import {
  UpsertReglaComisionDto,
  LiquidarComisionesDto,
} from './dto/comisiones.dto';
import { NegocioId } from '../common/decorators/negocio-id.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ParseUuidPipe } from '../common/pipes/parse-uuid.pipe';

@Controller('comisiones')
@Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL', 'CONTADOR')
export class ComisionesController {
  constructor(private readonly comisionesService: ComisionesService) {}

  @Get('reglas/:empleadoId')
  async obtenerRegla(
    @NegocioId() negocioId: string,
    @Param('empleadoId', ParseUuidPipe) empleadoId: string,
  ) {
    return this.comisionesService.obtenerRegla(negocioId, empleadoId);
  }

  @Put('reglas/:empleadoId')
  @Roles('DUENO', 'ADMIN')
  async upsertRegla(
    @NegocioId() negocioId: string,
    @Param('empleadoId', ParseUuidPipe) empleadoId: string,
    @Body() dto: UpsertReglaComisionDto,
  ) {
    return this.comisionesService.upsertRegla(negocioId, empleadoId, dto);
  }

  @Get()
  async listar(
    @NegocioId() negocioId: string,
    @Query('empleado_id') empleadoId?: string,
    @Query('esta_pagada') estaPagada?: string,
    @Query('pagina', new DefaultValuePipe(1), ParseIntPipe) pagina = 1,
    @Query('limite', new DefaultValuePipe(30), ParseIntPipe) limite = 30,
  ) {
    const pagadaBool =
      estaPagada === 'true' ? true : estaPagada === 'false' ? false : undefined;
    return this.comisionesService.listarComisiones(
      negocioId,
      empleadoId,
      pagadaBool,
      pagina,
      Math.min(limite, 50),
    );
  }

  @Post('liquidar')
  @Roles('DUENO', 'ADMIN', 'CONTADOR')
  async liquidar(
    @NegocioId() negocioId: string,
    @Body() dto: LiquidarComisionesDto,
  ) {
    return this.comisionesService.liquidarComisiones(negocioId, dto);
  }

  @Get('liquidaciones')
  async listarLiquidaciones(
    @NegocioId() negocioId: string,
    @Query('empleado_id') empleadoId?: string,
  ) {
    return this.comisionesService.listarLiquidaciones(negocioId, empleadoId);
  }
}
