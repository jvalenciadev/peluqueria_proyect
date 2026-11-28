import { Module } from '@nestjs/common';
import { PrismaModule } from '../common/prisma/prisma.module';
import { CajaService } from './caja.service';
import { VentasService } from './ventas.service';
import { CajaController } from './caja.controller';
import { OrdenesController } from './ordenes.controller';
import { GastosController } from './gastos.controller';

@Module({
  imports: [PrismaModule],
  providers: [CajaService, VentasService],
  controllers: [CajaController, OrdenesController, GastosController],
  exports: [VentasService, CajaService],
})
export class VentasModule {}
