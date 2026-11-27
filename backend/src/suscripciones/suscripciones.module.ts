import { Module } from '@nestjs/common';
import { PrismaModule } from '../common/prisma/prisma.module';
import { SuscripcionesService } from './suscripciones.service';
import { SuscripcionesController } from './suscripciones.controller';

@Module({
  imports: [PrismaModule],
  providers: [SuscripcionesService],
  controllers: [SuscripcionesController],
})
export class SuscripcionesModule {}
