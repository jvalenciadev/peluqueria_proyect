import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Param,
  Query,
  Body,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { estado_negocio, estado_suscripcion } from '@prisma/client';
import { SuperadminService } from './superadmin.service';
import {
  CrearPaisDto,
  ActualizarPaisDto,
  CrearDepartamentoDto,
  ActualizarDepartamentoDto,
  CrearCiudadDto,
  ActualizarCiudadDto,
} from './dto/geo-superadmin.dto';
import { CrearPlanSaasDto, ActualizarPlanSaasDto } from './dto/plan-saas.dto';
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

  @Post('geo/paises')
  async crearPais(@Body() dto: CrearPaisDto) {
    return this.svc.crearPais(dto);
  }

  @Put('geo/paises/:id')
  async actualizarPais(
    @Param('id', ParseUuidPipe) id: string,
    @Body() dto: ActualizarPaisDto,
  ) {
    return this.svc.actualizarPais(id, dto);
  }

  @Post('geo/departamentos')
  async crearDepartamento(@Body() dto: CrearDepartamentoDto) {
    return this.svc.crearDepartamento(dto);
  }

  @Put('geo/departamentos/:id')
  async actualizarDepartamento(
    @Param('id', ParseUuidPipe) id: string,
    @Body() dto: ActualizarDepartamentoDto,
  ) {
    return this.svc.actualizarDepartamento(id, dto);
  }

  @Post('geo/ciudades')
  async crearCiudad(@Body() dto: CrearCiudadDto) {
    return this.svc.crearCiudad(dto);
  }

  @Put('geo/ciudades/:id')
  async actualizarCiudad(
    @Param('id', ParseUuidPipe) id: string,
    @Body() dto: ActualizarCiudadDto,
  ) {
    return this.svc.actualizarCiudad(id, dto);
  }

  @Post('saas/planes')
  async crearPlanSaas(@Body() dto: CrearPlanSaasDto) {
    return this.svc.crearPlanSaas(dto);
  }

  @Put('saas/planes/:id')
  async actualizarPlanSaas(
    @Param('id', ParseUuidPipe) id: string,
    @Body() dto: ActualizarPlanSaasDto,
  ) {
    return this.svc.actualizarPlanSaas(id, dto);
  }

  @Put('negocios/:id/extra-cuotas')
  async asignarExtraCuotas(
    @Param('id', ParseUuidPipe) negocioId: string,
    @Body()
    dto: {
      extra_establecimientos?: number;
      extra_empleados?: number;
      extra_productos?: number;
    },
  ) {
    return this.svc.asignarExtraCuotas(negocioId, dto);
  }
}
