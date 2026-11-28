import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { InventarioService } from './inventario.service';
import { RegistrarCompraDto, AjustarStockDto } from './dto/compra-ajuste.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { NegocioId } from '../common/decorators/negocio-id.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ParseUuidPipe } from '../common/pipes/parse-uuid.pipe';
import type { AuthenticatedRequestUser } from '../common/types/jwt-payload.interface';

@Controller('inventario/movimientos')
@Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL')
export class ComprasController {
  constructor(private readonly inventarioService: InventarioService) {}

  @Post('compras')
  async registrarCompra(
    @NegocioId() negocioId: string,
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @Body() dto: RegistrarCompraDto,
  ) {
    return this.inventarioService.registrarCompra(negocioId, usuario.sub, dto);
  }

  @Get('compras')
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL', 'CAJERO')
  async listarCompras(
    @NegocioId() negocioId: string,
    @Query('establecimiento_id') establecimientoId?: string,
    @Query('pagina', new DefaultValuePipe(1), ParseIntPipe) pagina = 1,
    @Query('limite', new DefaultValuePipe(20), ParseIntPipe) limite = 20,
  ) {
    return this.inventarioService.listarCompras(negocioId, establecimientoId, pagina, Math.min(limite, 50));
  }

  @Get('compras/:id')
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL', 'CAJERO')
  async obtenerCompra(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.inventarioService.obtenerCompra(negocioId, id);
  }

  @Post('ajustes')
  async ajustarStock(
    @NegocioId() negocioId: string,
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @Body() dto: AjustarStockDto,
  ) {
    return this.inventarioService.ajustarStock(negocioId, usuario.sub, dto);
  }

  @Get('kardex')
  async kardex(
    @NegocioId() negocioId: string,
    @Query('establecimiento_id', ParseUuidPipe) establecimientoId: string,
    @Query('producto_id') productoId?: string,
    @Query('pagina', new DefaultValuePipe(1), ParseIntPipe) pagina = 1,
    @Query('limite', new DefaultValuePipe(30), ParseIntPipe) limite = 30,
  ) {
    return this.inventarioService.listarKardex(
      negocioId,
      establecimientoId,
      productoId,
      pagina,
      Math.min(limite, 50),
    );
  }
}
