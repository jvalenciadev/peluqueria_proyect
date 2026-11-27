import { Controller, Get, Param, Query } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { BuscarEstablecimientosDto } from './dto/buscar-establecimientos.dto';
import { GeoService } from './geo.service';

@Public()
@Controller('establecimientos')
export class EstablecimientosBusquedaController {
  constructor(private readonly geoService: GeoService) {}

  /** GET /api/v1/establecimientos/buscar?lat=-16.5&lng=-68.15&radio_km=10 */
  @Get('buscar')
  buscar(@Query() dto: BuscarEstablecimientosDto) {
    return this.geoService.buscarEstablecimientos(dto);
  }

  /** GET /api/v1/establecimientos/publico/:slug */
  @Get('publico/:slug')
  detallePublico(@Param('slug') slug: string) {
    return this.geoService.obtenerEstablecimientoPublicoPorSlug(slug);
  }
}
