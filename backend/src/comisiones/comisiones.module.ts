import { Module } from '@nestjs/common';
import { PrismaModule } from '../common/prisma/prisma.module';
import { ComisionesService } from './comisiones.service';
import { ComisionesController } from './comisiones.controller';

@Module({
  imports: [PrismaModule],
  providers: [ComisionesService],
  controllers: [ComisionesController],
  exports: [ComisionesService],
})
export class ComisionesModule {}
