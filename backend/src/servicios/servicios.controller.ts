import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { NegocioId } from '../common/decorators/negocio-id.decorator';
import { Permisos } from '../common/decorators/permisos.decorator';
import { SuscripcionGuard } from '../common/guards/suscripcion.guard';
import { ParseUuidPipe } from '../common/pipes/parse-uuid.pipe';
import { CreateCategoriaServicioDto } from './dto/create-categoria-servicio.dto';
import { CreateServicioDto } from './dto/create-servicio.dto';
import { UpdateServicioDto } from './dto/update-servicio.dto';
import { UpsertServicioOverrideDto } from './dto/upsert-servicio-override.dto';
import { ServiciosService } from './servicios.service';

@Controller('servicios')
export class ServiciosController {
  constructor(private readonly serviciosService: ServiciosService) {}

  // ─── Categorías ──────────────────────────────────────────────────────────

  /** GET /api/v1/servicios/categorias */
  @Permisos('servicio.ver')
  @Get('categorias')
  listarCategorias(@NegocioId() negocioId: string) {
    return this.serviciosService.listarCategorias(negocioId);
  }

  /** POST /api/v1/servicios/categorias */
  @UseGuards(SuscripcionGuard)
  @Permisos('servicio.gestionar')
  @Post('categorias')
  @HttpCode(HttpStatus.CREATED)
  crearCategoria(
    @NegocioId() negocioId: string,
    @Body() dto: CreateCategoriaServicioDto,
  ) {
    return this.serviciosService.crearCategoria(negocioId, dto);
  }

  /** DELETE /api/v1/servicios/categorias/:id */
  @UseGuards(SuscripcionGuard)
  @Permisos('servicio.gestionar')
  @Delete('categorias/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async eliminarCategoria(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ): Promise<void> {
    await this.serviciosService.eliminarCategoria(negocioId, id);
  }

  // ─── Servicios ───────────────────────────────────────────────────────────

  /** GET /api/v1/servicios?categoria_id=&establecimiento_id= */
  @Permisos('servicio.ver')
  @Get()
  listarServicios(
    @NegocioId() negocioId: string,
    @Query('categoria_id') categoriaId?: string,
    @Query('establecimiento_id') establecimientoId?: string,
  ) {
    return this.serviciosService.listarServicios(
      negocioId,
      categoriaId,
      establecimientoId,
    );
  }

  /** POST /api/v1/servicios */
  @UseGuards(SuscripcionGuard)
  @Permisos('servicio.gestionar')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  crearServicio(
    @NegocioId() negocioId: string,
    @Body() dto: CreateServicioDto,
  ) {
    return this.serviciosService.crearServicio(negocioId, dto);
  }

  /** PATCH /api/v1/servicios/:id */
  @UseGuards(SuscripcionGuard)
  @Permisos('servicio.gestionar')
  @Patch(':id')
  actualizarServicio(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Body() dto: UpdateServicioDto,
  ) {
    return this.serviciosService.actualizarServicio(negocioId, id, dto);
  }

  /** DELETE /api/v1/servicios/:id */
  @UseGuards(SuscripcionGuard)
  @Permisos('servicio.gestionar')
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async eliminarServicio(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ): Promise<void> {
    await this.serviciosService.eliminarServicio(negocioId, id);
  }

  // ─── Overrides Sucursal / Empleado ───────────────────────────────────────

  /** PUT /api/v1/servicios/:id/establecimientos/:establecimientoId */
  @UseGuards(SuscripcionGuard)
  @Permisos('servicio.override_sucursal')
  @Put(':id/establecimientos/:establecimientoId')
  upsertOverrideEstablecimiento(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Param('establecimientoId', ParseUuidPipe) establecimientoId: string,
    @Body() dto: UpsertServicioOverrideDto,
  ) {
    return this.serviciosService.upsertOverrideEstablecimiento(
      negocioId,
      id,
      establecimientoId,
      dto,
    );
  }

  /** PUT /api/v1/servicios/:id/empleados/:empleadoId */
  @UseGuards(SuscripcionGuard)
  @Permisos('servicio.override_empleado')
  @Put(':id/empleados/:empleadoId')
  upsertOverrideEmpleado(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Param('empleadoId', ParseUuidPipe) empleadoId: string,
    @Body() dto: UpsertServicioOverrideDto,
  ) {
    return this.serviciosService.upsertOverrideEmpleado(
      negocioId,
      id,
      empleadoId,
      dto,
    );
  }
}
