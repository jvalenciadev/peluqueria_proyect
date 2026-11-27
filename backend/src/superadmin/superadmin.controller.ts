import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  Body,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { estado_negocio, estado_suscripcion } from '@prisma/client';
import { SuperadminService } from './superadmin.service';
import { Roles } from '../common/decorators/roles.decorator';
import { ParseUuidPipe } from '../common/pipes/parse-uuid.pipe';

@Controller('superadmin')
@Roles('SUPERADMIN')
export class SuperadminController {
  constructor(private readonly svc: SuperadminService) {}

  @Get('metricas')
  async metricas() {
    return this.svc.metricasGlobales();
  }

  @Get('negocios')
  async listarNegocios(
    @Query('pagina', new DefaultValuePipe(1), ParseIntPipe) pagina = 1,
    @Query('limite', new DefaultValuePipe(20), ParseIntPipe) limite = 20,
  ) {
    return this.svc.listarNegocios(pagina, Math.min(limite, 50));
  }

  @Patch('negocios/:id/estado')
  async cambiarEstadoNegocio(
    @Param('id', ParseUuidPipe) id: string,
    @Body('estado') estado: estado_negocio,
  ) {
    return this.svc.cambiarEstadoNegocio(id, estado);
  }

  @Patch('suscripciones/:id/estado')
  async cambiarEstadoSuscripcion(
    @Param('id', ParseUuidPipe) id: string,
    @Body('estado') estado: estado_suscripcion,
  ) {
    return this.svc.cambiarEstadoSuscripcion(id, estado);
  }
}
