import { Controller, Get, Param } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { ParseUuidPipe } from '../common/pipes/parse-uuid.pipe';
import { GeoService } from './geo.service';

@Public()
@Controller('geo')
export class GeoController {
  constructor(private readonly geoService: GeoService) {}

  /** GET /api/v1/geo/paises */
  @Get('paises')
  listarPaises() {
    return this.geoService.listarPaises();
  }

  /** GET /api/v1/geo/paises/:paisId/departamentos */
  @Get('paises/:paisId/departamentos')
  listarDepartamentos(@Param('paisId', ParseUuidPipe) paisId: string) {
    return this.geoService.listarDepartamentos(paisId);
  }

  /** GET /api/v1/geo/departamentos/:departamentoId/ciudades */
  @Get('departamentos/:departamentoId/ciudades')
  listarCiudades(
    @Param('departamentoId', ParseUuidPipe) departamentoId: string,
  ) {
    return this.geoService.listarCiudades(departamentoId);
  }
}
