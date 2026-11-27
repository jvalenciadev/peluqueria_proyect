import { Module } from '@nestjs/common';
import { ColasModule } from '../colas/colas.module';
import { CitasController } from './citas.controller';
import { CitasService } from './citas.service';
import { DisponibilidadCitasService } from './disponibilidad-citas.service';

@Module({
  imports: [ColasModule],
  controllers: [CitasController],
  providers: [CitasService, DisponibilidadCitasService],
  exports: [CitasService],
})
export class CitasModule {}
