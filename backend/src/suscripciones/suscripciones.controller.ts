import { Controller, Get, Patch, Post, Body } from '@nestjs/common';
import { SuscripcionesService } from './suscripciones.service';
import { CambiarPlanDto } from './dto/suscripciones.dto';
import { Public } from '../common/decorators/public.decorator';
import { NegocioId } from '../common/decorators/negocio-id.decorator';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('suscripciones')
export class SuscripcionesController {
  constructor(private readonly svc: SuscripcionesService) {}

  @Public()
  @Get('planes')
  async listarPlanes() {
    return this.svc.listarPlanes();
  }

  @Get('actual')
  @Roles('DUENO', 'ADMIN', 'CONTADOR')
  async actual(@NegocioId() negocioId: string) {
    return this.svc.obtenerActual(negocioId);
  }

  @Patch('plan')
  @Roles('DUENO')
  async cambiarPlan(
    @NegocioId() negocioId: string,
    @Body() dto: CambiarPlanDto,
  ) {
    return this.svc.cambiarPlan(negocioId, dto);
  }

  @Get('pagos')
  @Roles('DUENO', 'ADMIN', 'CONTADOR')
  async pagos(@NegocioId() negocioId: string) {
    return this.svc.listarPagos(negocioId);
  }

  @Post('cancelar')
  @Roles('DUENO')
  async cancelar(@NegocioId() negocioId: string) {
    return this.svc.cancelarSuscripcion(negocioId);
  }

  /** POST /api/v1/saas/suscribir → alias semántico para suscribir a un plan */
  @Post('suscribir')
  @Roles('DUENO')
  async suscribir(
    @NegocioId() negocioId: string,
    @Body() dto: CambiarPlanDto,
  ) {
    return this.svc.cambiarPlan(negocioId, dto);
  }

  @Public()
  @Post('webhook-pago')
  async webhookPago(
    @Body()
    payload: {
      negocio_id: string;
      suscripcion_id: string;
      monto: number;
      moneda?: string;
      referencia_pasarela: string;
      pasarela?: string;
    },
  ) {
    return this.svc.procesarWebhookPago(payload);
  }
}
