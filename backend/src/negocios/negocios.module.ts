import { Module } from '@nestjs/common';
import { EstablecimientosController } from './establecimientos.controller';
import { EstablecimientosService } from './establecimientos.service';
import { NegociosController } from './negocios.controller';
import { NegociosService } from './negocios.service';

@Module({
  controllers: [NegociosController, EstablecimientosController],
  providers: [NegociosService, EstablecimientosService],
  exports: [NegociosService, EstablecimientosService],
})
export class NegociosModule {}
