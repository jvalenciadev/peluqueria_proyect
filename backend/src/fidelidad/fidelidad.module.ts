import { Module } from '@nestjs/common';
import { PrismaModule } from '../common/prisma/prisma.module';
import { FidelidadService } from './fidelidad.service';
import { FidelidadController } from './fidelidad.controller';

@Module({
  imports: [PrismaModule],
  providers: [FidelidadService],
  controllers: [FidelidadController],
  exports: [FidelidadService],
})
export class FidelidadModule {}
