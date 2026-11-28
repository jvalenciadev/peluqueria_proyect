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
  UseGuards,
} from '@nestjs/common';
import { NegocioId } from '../common/decorators/negocio-id.decorator';
import { Permisos } from '../common/decorators/permisos.decorator';
import { SuscripcionGuard } from '../common/guards/suscripcion.guard';
import { ParseUuidPipe } from '../common/pipes/parse-uuid.pipe';
import { CreateEstablecimientoDto } from './dto/create-establecimiento.dto';
import { CreateFotoEstablecimientoDto } from './dto/create-foto-establecimiento.dto';
import { UpdateEstablecimientoDto } from './dto/update-establecimiento.dto';
import { CrearFeriadoDto } from './dto/crear-feriado.dto';
import { EstablecimientosService } from './establecimientos.service';

@Controller('establecimientos')
export class EstablecimientosController {
  constructor(
    private readonly establecimientosService: EstablecimientosService,
  ) {}

  /** GET /api/v1/establecimientos */
  @Permisos('establecimiento.ver')
  @Get()
  listar(@NegocioId() negocioId: string) {
    return this.establecimientosService.listar(negocioId);
  }

  /** GET /api/v1/establecimientos/:id */
  @Permisos('establecimiento.ver')
  @Get(':id')
  obtenerPorId(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.establecimientosService.obtenerPorId(negocioId, id);
  }

  /** POST /api/v1/establecimientos */
  @UseGuards(SuscripcionGuard)
  @Permisos('establecimiento.gestionar')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  crear(
    @NegocioId() negocioId: string,
    @Body() dto: CreateEstablecimientoDto,
  ) {
    return this.establecimientosService.crear(negocioId, dto);
  }

  /** PATCH /api/v1/establecimientos/:id */
  @UseGuards(SuscripcionGuard)
  @Permisos('establecimiento.gestionar')
  @Patch(':id')
  actualizar(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Body() dto: UpdateEstablecimientoDto,
  ) {
    return this.establecimientosService.actualizar(negocioId, id, dto);
  }

  /** DELETE /api/v1/establecimientos/:id */
  @UseGuards(SuscripcionGuard)
  @Permisos('establecimiento.eliminar')
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async eliminar(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ): Promise<void> {
    await this.establecimientosService.eliminar(negocioId, id);
  }

  /** POST /api/v1/establecimientos/:id/fotos */
  @UseGuards(SuscripcionGuard)
  @Permisos('establecimiento.gestionar')
  @Post(':id/fotos')
  @HttpCode(HttpStatus.CREATED)
  agregarFoto(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Body() dto: CreateFotoEstablecimientoDto,
  ) {
    return this.establecimientosService.agregarFoto(negocioId, id, dto);
  }

  /** DELETE /api/v1/establecimientos/:id/fotos/:fotoId */
  @UseGuards(SuscripcionGuard)
  @Permisos('establecimiento.gestionar')
  @Delete(':id/fotos/:fotoId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async eliminarFoto(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Param('fotoId', ParseUuidPipe) fotoId: string,
  ): Promise<void> {
    await this.establecimientosService.eliminarFoto(negocioId, id, fotoId);
  }

  /** GET /api/v1/establecimientos/:id/horarios */
  @Permisos('establecimiento.ver')
  @Get(':id/horarios')
  horarios(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.establecimientosService.obtenerHorarios(negocioId, id);
  }

  /** GET /api/v1/establecimientos/:id/feriados */
  @Permisos('establecimiento.ver')
  @Get(':id/feriados')
  listarFeriados(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.establecimientosService.listarFeriados(negocioId, id);
  }

  /** POST /api/v1/establecimientos/:id/feriados */
  @UseGuards(SuscripcionGuard)
  @Permisos('establecimiento.gestionar')
  @Post(':id/feriados')
  @HttpCode(HttpStatus.CREATED)
  crearFeriado(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Body() dto: CrearFeriadoDto,
  ) {
    return this.establecimientosService.crearFeriado(negocioId, id, dto);
  }

  /** DELETE /api/v1/establecimientos/feriados/:feriadoId */
  @UseGuards(SuscripcionGuard)
  @Permisos('establecimiento.gestionar')
  @Delete('feriados/:feriadoId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async eliminarFeriado(
    @NegocioId() negocioId: string,
    @Param('feriadoId', ParseUuidPipe) feriadoId: string,
  ): Promise<void> {
    await this.establecimientosService.eliminarFeriado(negocioId, feriadoId);
  }
}
