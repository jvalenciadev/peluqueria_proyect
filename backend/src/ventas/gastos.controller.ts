import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { NegocioId } from '../common/decorators/negocio-id.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ParseUuidPipe } from '../common/pipes/parse-uuid.pipe';
import type { AuthenticatedRequestUser } from '../common/types/jwt-payload.interface';
import { CrearGastoDto } from './dto/crear-gasto.dto';

@Controller('gastos')
@Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL', 'CAJERO')
export class GastosController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async crear(
    @NegocioId() negocioId: string,
    @CurrentUser() usuario: AuthenticatedRequestUser,
    @Body() dto: CrearGastoDto,
  ) {
    return this.prisma.withRls((tx) =>
      tx.gastos_establecimiento.create({
        data: {
          negocio_id: negocioId,
          establecimiento_id: dto.establecimiento_id,
          turno_caja_id: dto.turno_caja_id ?? null,
          usuario_id: usuario.sub,
          categoria: dto.categoria,
          monto: new Prisma.Decimal(dto.monto),
          descripcion: dto.descripcion,
          comprobante_url: dto.comprobante_url ?? null,
        },
      }),
    );
  }

  @Get()
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL', 'CAJERO', 'CONTADOR')
  async listar(
    @NegocioId() negocioId: string,
    @Query('establecimiento_id') establecimientoId?: string,
  ) {
    return this.prisma.withRls((tx) =>
      tx.gastos_establecimiento.findMany({
        where: {
          negocio_id: negocioId,
          ...(establecimientoId ? { establecimiento_id: establecimientoId } : {}),
        },
        orderBy: { fecha_gasto: 'desc' },
        take: 100,
      }),
    );
  }

  @Delete(':id')
  @Roles('DUENO', 'ADMIN', 'ENCARGADO_SUCURSAL')
  @HttpCode(HttpStatus.NO_CONTENT)
  async eliminar(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) id: string,
  ): Promise<void> {
    await this.prisma.withRls((tx) =>
      tx.gastos_establecimiento.deleteMany({
        where: { id, negocio_id: negocioId },
      }),
    );
  }
}
