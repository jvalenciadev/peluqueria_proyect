import {
  Body,
  Controller,
  Get,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { NegocioId } from '../common/decorators/negocio-id.decorator';
import { Permisos } from '../common/decorators/permisos.decorator';
import { SuscripcionGuard } from '../common/guards/suscripcion.guard';
import { UpdateNegocioDto } from './dto/update-negocio.dto';
import { NegociosService } from './negocios.service';

@Controller('negocios')
export class NegociosController {
  constructor(private readonly negociosService: NegociosService) {}

  /** GET /api/v1/negocios/actual */
  @Permisos('negocio.ver')
  @Get('actual')
  obtenerActual(@NegocioId() negocioId: string) {
    return this.negociosService.obtenerActual(negocioId);
  }

  /** PATCH /api/v1/negocios/actual */
  @UseGuards(SuscripcionGuard)
  @Permisos('negocio.gestionar')
  @Patch('actual')
  actualizarActual(
    @NegocioId() negocioId: string,
    @Body() dto: UpdateNegocioDto,
  ) {
    return this.negociosService.actualizarActual(negocioId, dto);
  }
}
