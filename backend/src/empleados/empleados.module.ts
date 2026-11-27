import { Module } from '@nestjs/common';
import { EmpleadosController } from './empleados.controller';
import { EmpleadosService } from './empleados.service';
import { HorariosService } from './horarios.service';

@Module({
  controllers: [EmpleadosController],
  providers: [EmpleadosService, HorariosService],
  exports: [EmpleadosService, HorariosService],
})
export class EmpleadosModule {}
