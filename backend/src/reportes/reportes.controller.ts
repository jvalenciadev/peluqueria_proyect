import { Controller, Get, Query } from '@nestjs/common';
import { ReportesService } from './reportes.service';
import { NegocioId } from '../common/decorators/negocio-id.decorator';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('reportes')
@Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL', 'CONTADOR')
export class ReportesController {
  constructor(private readonly reportesService: ReportesService) {}

  @Get('ingresos')
  async ingresos(
    @NegocioId() negocioId: string,
    @Query('establecimiento_id') establecimientoId?: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ) {
    return this.reportesService.resumenIngresos(
      negocioId,
      establecimientoId,
      desde,
      hasta,
    );
  }

  @Get('ocupacion')
  async ocupacion(
    @NegocioId() negocioId: string,
    @Query('establecimiento_id') establecimientoId?: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ) {
    return this.reportesService.ocupacionEmpleados(
      negocioId,
      establecimientoId,
      desde,
      hasta,
    );
  }

  @Get('stock-bajo')
  async stockBajo(
    @NegocioId() negocioId: string,
    @Query('establecimiento_id') establecimientoId?: string,
  ) {
    return this.reportesService.productosStockBajo(negocioId, establecimientoId);
  }
}
