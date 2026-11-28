import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { InventarioService } from './inventario.service';
import { CrearCategoriaProductoDto, CrearProductoDto, ActualizarProductoDto, ActualizarCategoriaProductoDto } from './dto/producto.dto';
import { NegocioId } from '../common/decorators/negocio-id.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ParseUuidPipe } from '../common/pipes/parse-uuid.pipe';

@Controller('inventario/productos')
@Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL', 'CAJERO')
export class ProductosController {
  constructor(private readonly inventarioService: InventarioService) {}

  @Post('categorias')
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL')
  async crearCategoria(
    @NegocioId() negocioId: string,
    @Body() dto: CrearCategoriaProductoDto,
  ) {
    return this.inventarioService.crearCategoria(negocioId, dto);
  }

  @Get('categorias')
  async listarCategorias(@NegocioId() negocioId: string) {
    return this.inventarioService.listarCategorias(negocioId);
  }

  @Put('categorias/:id')
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL')
  async actualizarCategoria(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Body() dto: ActualizarCategoriaProductoDto,
  ) {
    return this.inventarioService.actualizarCategoria(negocioId, id, dto);
  }

  @Delete('categorias/:id')
  @Roles('DUENO', 'ADMIN')
  async eliminarCategoria(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.inventarioService.eliminarCategoria(negocioId, id);
  }

  @Post()
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL')
  async crear(
    @NegocioId() negocioId: string,
    @Body() dto: CrearProductoDto,
  ) {
    return this.inventarioService.crearProducto(negocioId, dto);
  }

  @Get()
  async listar(
    @NegocioId() negocioId: string,
    @Query('establecimiento_id') establecimientoId?: string,
    @Query('categoria_id') categoriaId?: string,
  ) {
    return this.inventarioService.listarProductos(
      negocioId,
      establecimientoId,
      categoriaId,
    );
  }

  @Get(':id')
  async obtener(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.inventarioService.obtenerProducto(negocioId, id);
  }

  @Put(':id')
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL')
  async actualizar(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Body() dto: ActualizarProductoDto,
  ) {
    return this.inventarioService.actualizarProducto(negocioId, id, dto);
  }

  @Delete(':id')
  @Roles('DUENO', 'ADMIN')
  async eliminar(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.inventarioService.eliminarProducto(negocioId, id);
  }
}
