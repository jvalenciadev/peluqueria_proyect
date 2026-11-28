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
import { Public } from '../common/decorators/public.decorator';
import { SuscripcionGuard } from '../common/guards/suscripcion.guard';
import { ParseUuidPipe } from '../common/pipes/parse-uuid.pipe';
import type { AuthenticatedRequestUser } from '../common/types/jwt-payload.interface';
import { ColasService } from './colas.service';
import { AgregarServicioTicketDto } from './dto/agregar-servicio-ticket.dto';
import { CancelarTicketDto } from './dto/cancelar-ticket.dto';
import { CrearTicketDto } from './dto/crear-ticket.dto';
import { TransferirTicketDto } from './dto/transferir-ticket.dto';

@Controller('colas')
export class ColasController {
  constructor(private readonly colasService: ColasService) {}

  /** GET /api/v1/colas/establecimiento/:establecimientoId?empleado_id= */
  @Permisos('cola.ver')
  @Get('establecimiento/:establecimientoId')
  listarColaActiva(
    @NegocioId() negocioId: string,
    @Param('establecimientoId', ParseUuidPipe) establecimientoId: string,
    @Query('empleado_id') empleadoId?: string,
  ) {
    return this.colasService.listarColaActiva(
      negocioId,
      establecimientoId,
      empleadoId,
    );
  }

  /** GET /api/v1/colas/tickets/:id */
  @Permisos('cola.ver')
  @Get('tickets/:id')
  obtenerTicket(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.colasService.obtenerTicket(negocioId, id);
  }

  /** GET /api/v1/colas/tickets/:id/posicion */
  @Permisos('cola.ver')
  @Get('tickets/:id/posicion')
  obtenerPosicionTicket(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.colasService.obtenerPosicionTicket(negocioId, id);
  }

  /** POST /api/v1/colas/tickets (protegido con IdempotencyMiddleware) */
  @UseGuards(SuscripcionGuard)
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @Permisos('cola.crear_presencial')
  @Post('tickets')
  @HttpCode(HttpStatus.CREATED)
  crearTicket(
    @NegocioId() negocioId: string,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Body() dto: CrearTicketDto,
  ) {
    return this.colasService.crearTicket(negocioId, user.sub, dto);
  }

  /** PATCH /api/v1/colas/tickets/:id/llamar */
  @UseGuards(SuscripcionGuard)
  @Permisos('cola.operar')
  @Patch('tickets/:id/llamar')
  llamar(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @CurrentUser() user: AuthenticatedRequestUser,
  ) {
    return this.colasService.llamarTicket(negocioId, id, user.sub);
  }

  /** PATCH /api/v1/colas/tickets/:id/iniciar */
  @UseGuards(SuscripcionGuard)
  @Permisos('cola.operar')
  @Patch('tickets/:id/iniciar')
  iniciar(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @CurrentUser() user: AuthenticatedRequestUser,
  ) {
    return this.colasService.iniciarAtencion(negocioId, id, user.sub);
  }

  /** PATCH /api/v1/colas/tickets/:id/pausar */
  @UseGuards(SuscripcionGuard)
  @Permisos('cola.operar')
  @Patch('tickets/:id/pausar')
  pausar(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @CurrentUser() user: AuthenticatedRequestUser,
  ) {
    return this.colasService.pausarTicket(negocioId, id, user.sub);
  }

  /** PATCH /api/v1/colas/tickets/:id/reanudar */
  @UseGuards(SuscripcionGuard)
  @Permisos('cola.operar')
  @Patch('tickets/:id/reanudar')
  reanudar(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @CurrentUser() user: AuthenticatedRequestUser,
  ) {
    return this.colasService.reanudarTicket(negocioId, id, user.sub);
  }

  /** PATCH /api/v1/colas/tickets/:id/completar */
  @UseGuards(SuscripcionGuard)
  @Permisos('cola.operar')
  @Patch('tickets/:id/completar')
  completar(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @CurrentUser() user: AuthenticatedRequestUser,
  ) {
    return this.colasService.completarTicket(negocioId, id, user.sub);
  }

  /** PATCH /api/v1/colas/tickets/:id/no-asistio */
  @UseGuards(SuscripcionGuard)
  @Permisos('cola.operar')
  @Patch('tickets/:id/no-asistio')
  noAsistio(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @CurrentUser() user: AuthenticatedRequestUser,
  ) {
    return this.colasService.marcarNoAsistio(negocioId, id, user.sub);
  }

  /** PATCH /api/v1/colas/tickets/:id/cancelar */
  @UseGuards(SuscripcionGuard)
  @Permisos('cola.ver')
  @Patch('tickets/:id/cancelar')
  cancelar(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Body() dto: CancelarTicketDto,
  ) {
    return this.colasService.cancelarTicket(negocioId, id, user.sub, dto.motivo);
  }

  /** POST /api/v1/colas/tickets/:id/transferir */
  @UseGuards(SuscripcionGuard)
  @Permisos('cola.transferir')
  @Post('tickets/:id/transferir')
  transferir(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Body() dto: TransferirTicketDto,
  ) {
    return this.colasService.transferirTicket(negocioId, id, user.sub, dto);
  }

  /** GET /api/v1/colas/establecimiento/:establecimientoId/pantalla-turnos (Público TV) */
  @Public()
  @Get('establecimiento/:establecimientoId/pantalla-turnos')
  pantallaTurnos(@Param('establecimientoId', ParseUuidPipe) establecimientoId: string) {
    return this.colasService.pantallaTurnos(establecimientoId);
  }

  /** GET /api/v1/colas/tickets/:id/servicios */
  @Permisos('cola.ver')
  @Get('tickets/:id/servicios')
  listarServicios(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.colasService.listarServiciosTicket(negocioId, id);
  }

  /** POST /api/v1/colas/tickets/:id/servicios */
  @UseGuards(SuscripcionGuard)
  @Permisos('cola.operar')
  @Post('tickets/:id/servicios')
  agregarServicio(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
    @Body() dto: AgregarServicioTicketDto,
  ) {
    return this.colasService.agregarServicioTicket(negocioId, id, dto.servicio_id);
  }

  /** GET /api/v1/colas/tickets/:id/historial-estados */
  @Permisos('cola.ver')
  @Get('tickets/:id/historial-estados')
  historialEstados(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.colasService.historialEstadosTicket(negocioId, id);
  }
}
