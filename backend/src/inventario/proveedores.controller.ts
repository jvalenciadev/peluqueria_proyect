import { Controller, Get, Post, Body } from '@nestjs/common';
import { InventarioService } from './inventario.service';
import { CrearProveedorDto } from './dto/proveedor.dto';
import { NegocioId } from '../common/decorators/negocio-id.decorator';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('inventario/proveedores')
@Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL')
export class ProveedoresController {
  constructor(private readonly inventarioService: InventarioService) {}

  @Post()
  async crear(
    @NegocioId() negocioId: string,
    @Body() dto: CrearProveedorDto,
  ) {
    return this.inventarioService.crearProveedor(negocioId, dto);
  }

  @Get()
  async listar(@NegocioId() negocioId: string) {
    return this.inventarioService.listarProveedores(negocioId);
  }
}
