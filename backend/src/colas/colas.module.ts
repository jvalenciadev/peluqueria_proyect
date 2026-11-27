import { Module } from '@nestjs/common';
import { ColasController } from './colas.controller';
import { ColasService } from './colas.service';
import { DisponibilidadColaService } from './disponibilidad-cola.service';
import { LockService } from './lock.service';

@Module({
  controllers: [ColasController],
  providers: [ColasService, LockService, DisponibilidadColaService],
  exports: [ColasService, LockService, DisponibilidadColaService],
})
export class ColasModule {}
