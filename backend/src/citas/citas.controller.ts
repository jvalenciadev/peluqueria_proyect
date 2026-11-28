import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { NegocioId } from '../common/decorators/negocio-id.decorator';
import { Permisos } from '../common/decorators/permisos.decorator';
import { SuscripcionGuard } from '../common/guards/suscripcion.guard';
import { ParseUuidPipe } from '../common/pipes/parse-uuid.pipe';
import type { AuthenticatedRequestUser } from '../common/types/jwt-payload.interface';
import { CitasService } from './citas.service';
import { CheckinCitaDto } from './dto/checkin-cita.dto';
import { CrearCitaDto } from './dto/crear-cita.dto';
import { ReprogramarCitaDto } from './dto/reprogramar-cita.dto';

@Controller('citas')
export class CitasController {
  constructor(private readonly citasService: CitasService) {}

  /** GET /api/v1/citas?establecimiento_id=&fecha=YYYY-MM-DD */
  @Permisos('cita.ver')
  @Get()
  listar(
    @NegocioId() negocioId: string,
    @Query('establecimiento_id') establecimientoId?: string,
    @Query('fecha') fecha?: string,
  ) {
    return this.citasService.listar(negocioId, establecimientoId, fecha);
  }

  /** POST /api/v1/citas */
  @UseGuards(SuscripcionGuard)
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @Permisos('cita.gestionar')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  crear(@NegocioId() negocioId: string, @Body() dto: CrearCitaDto) {
    return this.citasService.crear(negocioId, dto);
  }

  /** PATCH /api/v1/citas/:id/reprogramar */
  @UseGuards(SuscripcionGuard)
  @Permisos('cita.gestionar')
  @Patch(':id/reprogramar')
  reprogramar(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Body() dto: ReprogramarCitaDto,
  ) {
    return this.citasService.reprogramar(negocioId, id, dto);
  }

  /** PATCH /api/v1/citas/:id/cancelar */
  @UseGuards(SuscripcionGuard)
  @Permisos('cita.gestionar')
  @Patch(':id/cancelar')
  cancelar(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.citasService.cancelar(negocioId, id);
  }

  /** POST /api/v1/citas/:id/checkin */
  @UseGuards(SuscripcionGuard)
  @Permisos('cita.checkin')
  @Post(':id/checkin')
  checkin(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Body() dto: CheckinCitaDto,
  ) {
    return this.citasService.checkin(negocioId, id, user.sub, dto);
  }

  /** GET /api/v1/citas/disponibilidad?establecimiento_id=&empleado_id=&fecha=YYYY-MM-DD */
  @Permisos('cita.ver')
  @Get('disponibilidad')
  disponibilidad(
    @NegocioId() negocioId: string,
    @Query('establecimiento_id', ParseUuidPipe) establecimientoId: string,
    @Query('empleado_id', ParseUuidPipe) empleadoId: string,
    @Query('fecha') fecha: string,
  ) {
    return this.citasService.obtenerDisponibilidad(
      negocioId,
      establecimientoId,
      empleadoId,
      fecha || new Date().toISOString().slice(0, 10),
    );
  }

  /** GET /api/v1/citas/:id */
  @Permisos('cita.ver')
  @Get(':id')
  obtenerPorId(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.citasService.obtenerPorId(negocioId, id);
  }
}
