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

  @Get('dashboard')
  async dashboard(
    @NegocioId() negocioId: string,
    @Query('establecimiento_id') establecimientoId?: string,
  ) {
    return this.reportesService.dashboard(negocioId, establecimientoId);
  }

  @Get('ventas-periodo')
  async ventasPeriodo(
    @NegocioId() negocioId: string,
    @Query('establecimiento_id') establecimientoId?: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ) {
    return this.reportesService.ventasPeriodo(negocioId, establecimientoId, desde, hasta);
  }

  @Get('duracion-servicios')
  async duracionServicios(
    @NegocioId() negocioId: string,
    @Query('establecimiento_id') establecimientoId?: string,
  ) {
    return this.reportesService.duracionServicios(negocioId, establecimientoId);
  }

  @Get('horas-pico')
  async horasPico(
    @NegocioId() negocioId: string,
    @Query('establecimiento_id') establecimientoId?: string,
  ) {
    return this.reportesService.horasPico(negocioId, establecimientoId);
  }

  @Get('rentabilidad-servicios')
  async rentabilidadServicios(
    @NegocioId() negocioId: string,
    @Query('establecimiento_id') establecimientoId?: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ) {
    return this.reportesService.rentabilidadServicios(negocioId, establecimientoId, desde, hasta);
  }

  @Get('rendimiento-barberos')
  async rendimientoBarberos(
    @NegocioId() negocioId: string,
    @Query('establecimiento_id') establecimientoId?: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ) {
    return this.reportesService.rendimientoBarberos(negocioId, establecimientoId, desde, hasta);
  }
}
