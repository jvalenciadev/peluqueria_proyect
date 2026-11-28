import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  ParseIntPipe,
  DefaultValuePipe,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { Roles } from '../common/decorators/roles.decorator';
import { ParseUuidPipe } from '../common/pipes/parse-uuid.pipe';

@Controller('infra/outbox')
@Roles('SUPERADMIN')
export class InfraController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('pendientes')
  async listarPendientes(
    @Query('limite', new DefaultValuePipe(50), ParseIntPipe) limite = 50,
  ) {
    return this.prisma.eventos_outbox.findMany({
      where: { estado: 'PENDIENTE' },
      orderBy: { secuencia: 'asc' },
      take: Math.min(limite, 200),
    });
  }

  @Post(':id/procesado')
  async marcarProcesado(@Param('id', ParseUuidPipe) id: string) {
    const evento = await this.prisma.eventos_outbox.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!evento) throw new NotFoundException('Evento outbox no encontrado');

    return this.prisma.eventos_outbox.update({
      where: { id },
      data: {
        estado: 'PROCESADO',
        procesado_en: new Date(),
      },
    });
  }
}
