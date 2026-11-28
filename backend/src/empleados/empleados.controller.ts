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
import { CreateAusenciaDto } from './dto/create-ausencia.dto';
import { CreateEmpleadoDto } from './dto/create-empleado.dto';
import { CreateHorarioDto } from './dto/create-horario.dto';
import { UpdateEmpleadoDto } from './dto/update-empleado.dto';
import { EmpleadosService } from './empleados.service';
import { HorariosService } from './horarios.service';

@Controller('empleados')
export class EmpleadosController {
  constructor(
    private readonly empleadosService: EmpleadosService,
    private readonly horariosService: HorariosService,
  ) {}

  /** GET /api/v1/empleados?establecimiento_id= */
  @Permisos('empleado.ver')
  @Get()
  listar(
    @NegocioId() negocioId: string,
    @Query('establecimiento_id') establecimientoId?: string,
  ) {
    return this.empleadosService.listar(negocioId, establecimientoId);
  }

  /** GET /api/v1/empleados/:id */
  @Permisos('empleado.ver')
  @Get(':id')
  obtenerPorId(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.empleadosService.obtenerPorId(negocioId, id);
  }

  /** POST /api/v1/empleados */
  @UseGuards(SuscripcionGuard)
  @Permisos('empleado.gestionar')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  crear(@NegocioId() negocioId: string, @Body() dto: CreateEmpleadoDto) {
    return this.empleadosService.crear(negocioId, dto);
  }

  /** PATCH /api/v1/empleados/:id */
  @UseGuards(SuscripcionGuard)
  @Permisos('empleado.gestionar')
  @Patch(':id')
  actualizar(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Body() dto: UpdateEmpleadoDto,
  ) {
    return this.empleadosService.actualizar(negocioId, id, dto);
  }

  /** PATCH /api/v1/empleados/:id/disponibilidad */
  @UseGuards(SuscripcionGuard)
  @Permisos('cola.disponibilidad_propia')
  @Patch(':id/disponibilidad')
  cambiarDisponibilidad(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Body('disponible_para_cola') disponible: boolean,
  ) {
    return this.empleadosService.cambiarDisponibilidadCola(
      negocioId,
      id,
      Boolean(disponible),
    );
  }

  /** DELETE /api/v1/empleados/:id */
  @UseGuards(SuscripcionGuard)
  @Permisos('empleado.gestionar')
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async eliminar(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ): Promise<void> {
    await this.empleadosService.eliminar(negocioId, id);
  }

  // ─── Horarios ────────────────────────────────────────────────────────────

  /** GET /api/v1/empleados/:id/horarios */
  @Permisos('empleado.ver')
  @Get(':id/horarios')
  listarHorarios(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.horariosService.listarHorarios(negocioId, id);
  }

  /** POST /api/v1/empleados/:id/horarios */
  @UseGuards(SuscripcionGuard)
  @Permisos('horario.gestionar')
  @Post(':id/horarios')
  @HttpCode(HttpStatus.CREATED)
  crearHorario(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Body() dto: CreateHorarioDto,
  ) {
    return this.horariosService.crearHorario(negocioId, id, dto);
  }

  /** DELETE /api/v1/empleados/:id/horarios/:horarioId */
  @UseGuards(SuscripcionGuard)
  @Permisos('horario.gestionar')
  @Delete(':id/horarios/:horarioId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async eliminarHorario(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Param('horarioId', ParseUuidPipe) horarioId: string,
  ): Promise<void> {
    await this.horariosService.eliminarHorario(negocioId, id, horarioId);
  }

  // ─── Ausencias ───────────────────────────────────────────────────────────

  /** GET /api/v1/empleados/:id/ausencias */
  @Permisos('ausencia.ver')
  @Get(':id/ausencias')
  listarAusencias(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.horariosService.listarAusencias(negocioId, id);
  }

  /** POST /api/v1/empleados/:id/ausencias */
  @UseGuards(SuscripcionGuard)
  @Permisos('ausencia.gestionar')
  @Post(':id/ausencias')
  @HttpCode(HttpStatus.CREATED)
  crearAusencia(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Body() dto: CreateAusenciaDto,
  ) {
    return this.horariosService.crearAusencia(negocioId, id, dto);
  }

  /** DELETE /api/v1/empleados/:id/ausencias/:ausenciaId */
  @UseGuards(SuscripcionGuard)
  @Permisos('ausencia.gestionar')
  @Delete(':id/ausencias/:ausenciaId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async eliminarAusencia(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Param('ausenciaId', ParseUuidPipe) ausenciaId: string,
  ): Promise<void> {
    await this.horariosService.eliminarAusencia(negocioId, id, ausenciaId);
  }

  // ─── Sucursales del empleado ─────────────────────────────────────────────

  /** GET /api/v1/empleados/:id/sucursales */
  @Permisos('empleado.ver')
  @Get(':id/sucursales')
  listarSucursales(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.empleadosService.listarSucursales(negocioId, id);
  }

  /** POST /api/v1/empleados/:id/sucursales */
  @UseGuards(SuscripcionGuard)
  @Permisos('empleado.gestionar')
  @Post(':id/sucursales')
  @HttpCode(HttpStatus.CREATED)
  asignarSucursal(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Body('establecimiento_id', ParseUuidPipe) establecimientoId: string,
  ) {
    return this.empleadosService.asignarSucursal(negocioId, id, establecimientoId);
  }

  /** DELETE /api/v1/empleados/:id/sucursales/:estabId */
  @UseGuards(SuscripcionGuard)
  @Permisos('empleado.gestionar')
  @Delete(':id/sucursales/:estabId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removerSucursal(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Param('estabId', ParseUuidPipe) estabId: string,
  ): Promise<void> {
    await this.empleadosService.removerSucursal(negocioId, id, estabId);
  }

  /** PUT /api/v1/empleados/:id/disponibilidad-cola (alias doc) */
  @UseGuards(SuscripcionGuard)
  @Permisos('cola.disponibilidad_propia')
  @Put(':id/disponibilidad-cola')
  cambiarDisponibilidadColaV2(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Body('disponible_para_cola') disponible: boolean,
  ) {
    return this.empleadosService.cambiarDisponibilidadCola(negocioId, id, Boolean(disponible));
  }

  /** PUT /api/v1/empleados/:id (alias del PATCH, requerido por doc) */
  @UseGuards(SuscripcionGuard)
  @Permisos('empleado.gestionar')
  @Put(':id')
  actualizarV2(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Body() dto: UpdateEmpleadoDto,
  ) {
    return this.empleadosService.actualizar(negocioId, id, dto);
  }
}