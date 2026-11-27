import { Module } from '@nestjs/common';
import { PrismaModule } from '../common/prisma/prisma.module';
import { InventarioService } from './inventario.service';
import { ProductosController } from './productos.controller';
import { ProveedoresController } from './proveedores.controller';
import { ComprasController } from './compras.controller';

@Module({
  imports: [PrismaModule],
  providers: [InventarioService],
  controllers: [ProductosController, ProveedoresController, ComprasController],
  exports: [InventarioService],
})
export class InventarioModule {}
