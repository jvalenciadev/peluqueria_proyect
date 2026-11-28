import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { VentasService } from './ventas.service';
import { CrearOrdenVentaDto } from './dto/crear-orden-venta.dto';
import { RegistrarPagoOrdenDto } from './dto/pago-orden.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { NegocioId } from '../common/decorators/negocio-id.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ParseUuidPipe } from '../common/pipes/parse-uuid.pipe';
import type { AuthenticatedRequestUser } from '../common/types/jwt-payload.interface';

@Controller('ventas/ordenes')
@Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL', 'CAJERO')
export class OrdenesController {
  constructor(private readonly ventasService: VentasService) {}

  @Post()
  async crear(
    @NegocioId() negocioId: string,
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @Body() dto: CrearOrdenVentaDto,
  ) {
    return this.ventasService.crearOrden(negocioId, usuario.sub, dto);
  }

  @Get()
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL', 'CAJERO', 'CONTADOR')
  async listar(
    @NegocioId() negocioId: string,
    @Query('establecimiento_id') establecimientoId?: string,
    @Query('pagina', new DefaultValuePipe(1), ParseIntPipe) pagina = 1,
    @Query('limite', new DefaultValuePipe(20), ParseIntPipe) limite = 20,
  ) {
    return this.ventasService.listarOrdenes(
      negocioId,
      establecimientoId,
      pagina,
      Math.min(limite, 50),
    );
  }

  @Get(':id')
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL', 'CAJERO', 'CONTADOR')
  async obtener(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.ventasService.obtenerOrden(negocioId, id);
  }

  @Post(':id/pagos')
  async registrarPago(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Body() dto: RegistrarPagoOrdenDto,
  ) {
    return this.ventasService.registrarPagoOrden(negocioId, id, dto);
  }

  @Get(':id/pagos')
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL', 'CAJERO', 'CONTADOR')
  async listarPagos(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.ventasService.listarPagosOrden(negocioId, id);
  }

  @Post(':id/anular')
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL')
  async anular(
    @NegocioId() negocioId: string,
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.ventasService.anularOrden(negocioId, usuario.sub, id);
  }
}
