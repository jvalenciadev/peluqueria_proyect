import { Controller, Get, Param, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../common/decorators/public.decorator';
import { BuscarEstablecimientosDto, EstablecimientosCercanosDto } from './dto/buscar-establecimientos.dto';
import { GeoService } from './geo.service';

@Public()
@Controller('establecimientos')
export class EstablecimientosBusquedaController {
  constructor(private readonly geoService: GeoService) {}

  /** GET /api/v1/establecimientos/buscar?lat=&lng=&radio_km=&q=&ciudad_id= */
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Get('buscar')
  buscar(@Query() dto: BuscarEstablecimientosDto) {
    return this.geoService.buscarEstablecimientos(dto);
  }

  /** GET /api/v1/establecimientos/cercanos?lat=&lng=&radio_metros=&servicio_id=&limite= */
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Get('cercanos')
  cercanos(@Query() dto: EstablecimientosCercanosDto) {
    return this.geoService.buscarEstablecimientos({
      lat: dto.lat,
      lng: dto.lng,
      radio_km: (dto.radio_metros ?? 5000) / 1000,
      limit: dto.limite ?? 20,
    });
  }

  /** GET /api/v1/establecimientos/publico/:slug */
  @Get('publico/:slug')
  detallePublico(@Param('slug') slug: string) {
    return this.geoService.obtenerEstablecimientoPublicoPorSlug(slug);
  }
}
