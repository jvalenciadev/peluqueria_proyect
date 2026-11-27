import { Module } from '@nestjs/common';
import { EstablecimientosBusquedaController } from './establecimientos-busqueda.controller';
import { GeoController } from './geo.controller';
import { GeoService } from './geo.service';

@Module({
  controllers: [GeoController, EstablecimientosBusquedaController],
  providers: [GeoService],
  exports: [GeoService],
})
export class GeoModule {}
