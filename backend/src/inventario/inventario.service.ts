import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import {
  CrearCategoriaProductoDto,
  ActualizarCategoriaProductoDto,
  CrearProductoDto,
  ActualizarProductoDto,
} from './dto/producto.dto';
import { CrearProveedorDto } from './dto/proveedor.dto';
import {
  RegistrarCompraDto,
  AjustarStockDto,
  TipoAjuste,
} from './dto/compra-ajuste.dto';

@Injectable()
export class InventarioService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Categorías ──────────────────────────────────────────────────────────

  async crearCategoria(negocioId: string, dto: CrearCategoriaProductoDto) {
    return this.prisma.withRls((tx) =>
      tx.categorias_producto.create({
        data: {
          negocio_id: negocioId,
          nombre: dto.nombre,
          descripcion: dto.descripcion,
        },
      }),
    );
  }

  async listarCategorias(negocioId: string) {
    return this.prisma.withRls((tx) =>
      tx.categorias_producto.findMany({
        where: { negocio_id: negocioId, eliminado_en: null },
        orderBy: [{ orden: 'asc' }, { nombre: 'asc' }],
      }),
    );
  }

  async actualizarCategoria(
    negocioId: string,
    id: string,
    dto: ActualizarCategoriaProductoDto,
  ) {
    return this.prisma.withRls(async (tx) => {
      const cat = await tx.categorias_producto.findFirst({
        where: { id, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!cat) throw new NotFoundException('Categoría de producto no encontrada');

      return tx.categorias_producto.update({
        where: { id },
        data: {
          ...(dto.nombre !== undefined ? { nombre: dto.nombre } : {}),
          ...(dto.descripcion !== undefined ? { descripcion: dto.descripcion } : {}),
          actualizado_en: new Date(),
        },
      });
    });
  }

  async eliminarCategoria(negocioId: string, id: string) {
    return this.prisma.withRls(async (tx) => {
      const cat = await tx.categorias_producto.findFirst({
        where: { id, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!cat) throw new NotFoundException('Categoría de producto no encontrada');

      return tx.categorias_producto.update({
        where: { id },
        data: { eliminado_en: new Date(), actualizado_en: new Date() },
      });
    });
  }

  // ── Productos ───────────────────────────────────────────────────────────

  async crearProducto(negocioId: string, dto: CrearProductoDto) {
    return this.prisma.withRls(async (tx) => {
      const cat = await tx.categorias_producto.findFirst({
        where: { id: dto.categoria_id, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!cat) {
        throw new NotFoundException('Categoría de producto no encontrada');
      }

      return tx.productos.create({
        data: {
          negocio_id: negocioId,
          categoria_id: dto.categoria_id,
          nombre: dto.nombre,
          sku: dto.sku,
          codigo_barras: dto.codigo_barras,
          descripcion: dto.descripcion,
          precio_costo: new Prisma.Decimal(dto.precio_costo),
          precio_venta: new Prisma.Decimal(dto.precio_venta),
          controla_stock: dto.controla_stock ?? true,
        },
      });
    });
  }

  async listarProductos(
    negocioId: string,
    establecimientoId?: string,
    categoriaId?: string,
  ) {
    return this.prisma.withRls((tx) =>
      tx.productos.findMany({
        where: {
          negocio_id: negocioId,
          eliminado_en: null,
          ...(categoriaId ? { categoria_id: categoriaId } : {}),
        },
        orderBy: { nombre: 'asc' },
        include: {
          categorias_producto: { select: { id: true, nombre: true } },
          inventario_establecimiento: establecimientoId
            ? { where: { establecimiento_id: establecimientoId } }
            : true,
        },
      }),
    );
  }

  async eliminarProducto(negocioId: string, id: string) {
    return this.prisma.withRls(async (tx) => {
      const prod = await tx.productos.findFirst({
        where: { id, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!prod) throw new NotFoundException('Producto no encontrado');

      return tx.productos.update({
        where: { id },
        data: { eliminado_en: new Date(), esta_activo: false },
      });
    });
  }

  async obtenerProducto(negocioId: string, id: string) {
    return this.prisma.withRls(async (tx) => {
      const prod = await tx.productos.findFirst({
        where: { id, negocio_id: negocioId, eliminado_en: null },
        include: {
          categorias_producto: { select: { id: true, nombre: true } },
          inventario_establecimiento: {
            include: { establecimientos: { select: { id: true, nombre: true } } },
          },
        },
      });
      if (!prod) throw new NotFoundException('Producto no encontrado');
      return prod;
    });
  }

  async actualizarProducto(
    negocioId: string,
    id: string,
    dto: ActualizarProductoDto,
  ) {
    return this.prisma.withRls(async (tx) => {
      const prod = await tx.productos.findFirst({
        where: { id, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!prod) throw new NotFoundException('Producto no encontrado');

      if (dto.categoria_id) {
        const cat = await tx.categorias_producto.findFirst({
          where: { id: dto.categoria_id, negocio_id: negocioId, eliminado_en: null },
          select: { id: true },
        });
        if (!cat) throw new NotFoundException('Categoría de producto no encontrada');
      }

      return tx.productos.update({
        where: { id },
        data: {
          ...(dto.categoria_id !== undefined ? { categoria_id: dto.categoria_id } : {}),
          ...(dto.nombre !== undefined ? { nombre: dto.nombre } : {}),
          ...(dto.sku !== undefined ? { sku: dto.sku } : {}),
          ...(dto.codigo_barras !== undefined ? { codigo_barras: dto.codigo_barras } : {}),
          ...(dto.descripcion !== undefined ? { descripcion: dto.descripcion } : {}),
          ...(dto.precio_costo !== undefined
            ? { precio_costo: new Prisma.Decimal(dto.precio_costo) }
            : {}),
          ...(dto.precio_venta !== undefined
            ? { precio_venta: new Prisma.Decimal(dto.precio_venta) }
            : {}),
          ...(dto.controla_stock !== undefined ? { controla_stock: dto.controla_stock } : {}),
          ...(dto.esta_activo !== undefined ? { esta_activo: dto.esta_activo } : {}),
          actualizado_en: new Date(),
        },
      });
    });
  }

  // ── Proveedores ─────────────────────────────────────────────────────────

  async crearProveedor(negocioId: string, dto: CrearProveedorDto) {
    return this.prisma.withRls((tx) =>
      tx.proveedores.create({
        data: {
          negocio_id: negocioId,
          ...dto,
        },
      }),
    );
  }

  async listarProveedores(negocioId: string) {
    return this.prisma.withRls((tx) =>
      tx.proveedores.findMany({
        where: { negocio_id: negocioId, eliminado_en: null },
        orderBy: { nombre: 'asc' },
      }),
    );
  }

  // ── Compras y Movimientos ───────────────────────────────────────────────

  async registrarCompra(
    negocioId: string,
    usuarioId: string,
    dto: RegistrarCompraDto,
  ) {
    if (dto.items.length === 0) {
      throw new BadRequestException('La compra debe incluir al menos un ítem');
    }

    return this.prisma.withRls(async (tx) => {
      const est = await tx.establecimientos.findFirst({
        where: { id: dto.establecimiento_id, negocio_id: negocioId, eliminado_en: null },
        select: { id: true },
      });
      if (!est) throw new NotFoundException('Establecimiento no encontrado');

      let totalCompra = new Prisma.Decimal(0);
      const detalles: Prisma.detalle_compras_stockCreateManyCompras_stockInput[] = [];

      for (const item of dto.items) {
        const prod = await tx.productos.findFirst({
          where: { id: item.producto_id, negocio_id: negocioId, eliminado_en: null },
          select: { id: true },
        });
        if (!prod) {
          throw new NotFoundException(`Producto ${item.producto_id} no encontrado`);
        }

        const costo = new Prisma.Decimal(item.costo_unitario);
        const subtotal = costo.mul(item.cantidad);
        totalCompra = totalCompra.add(subtotal);

        detalles.push({
          negocio_id: negocioId,
          producto_id: item.producto_id,
          cantidad: item.cantidad,
          costo_unitario: costo,
          subtotal,
        });

        const invActual = await tx.inventario_establecimiento.findUnique({
          where: {
            establecimiento_id_producto_id: {
              establecimiento_id: dto.establecimiento_id,
              producto_id: item.producto_id,
            },
          },
        });

        const nuevoStock = (invActual?.stock_actual ?? 0) + item.cantidad;

        await tx.inventario_establecimiento.upsert({
          where: {
            establecimiento_id_producto_id: {
              establecimiento_id: dto.establecimiento_id,
              producto_id: item.producto_id,
            },
          },
          create: {
            negocio_id: negocioId,
            establecimiento_id: dto.establecimiento_id,
            producto_id: item.producto_id,
            stock_actual: nuevoStock,
          },
          update: {
            stock_actual: nuevoStock,
            actualizado_en: new Date(),
          },
        });

        await tx.movimientos_inventario.create({
          data: {
            negocio_id: negocioId,
            establecimiento_id: dto.establecimiento_id,
            producto_id: item.producto_id,
            tipo_movimiento: 'ENTRADA',
            cantidad: item.cantidad,
            stock_resultante: nuevoStock,
            usuario_id: usuarioId,
            notas: dto.numero_factura ? `Compra Factura ${dto.numero_factura}` : 'Compra de stock',
          },
        });
      }

      return tx.compras_stock.create({
        data: {
          negocio_id: negocioId,
          establecimiento_id: dto.establecimiento_id,
          proveedor_id: dto.proveedor_id ?? null,
          numero_factura: dto.numero_factura,
          total_compra: totalCompra,
          notas: dto.notas,
          detalle_compras_stock: {
            createMany: { data: detalles },
          },
        },
        include: {
          detalle_compras_stock: true,
        },
      });
    });
  }

  async ajustarStock(
    negocioId: string,
    usuarioId: string,
    dto: AjustarStockDto,
  ) {
    return this.prisma.withRls(async (tx) => {
      const inv = await tx.inventario_establecimiento.findUnique({
        where: {
          establecimiento_id_producto_id: {
            establecimiento_id: dto.establecimiento_id,
            producto_id: dto.producto_id,
          },
        },
      });
      const stockActual = inv?.stock_actual ?? 0;
      const delta =
        dto.tipo_movimiento === TipoAjuste.AJUSTE_POSITIVO
          ? dto.cantidad
          : -dto.cantidad;
      const nuevoStock = stockActual + delta;

      if (nuevoStock < 0) {
        throw new BadRequestException(
          `El ajuste dejaría el stock en negativo (actual: ${stockActual})`,
        );
      }

      const actualizado = await tx.inventario_establecimiento.upsert({
        where: {
          establecimiento_id_producto_id: {
            establecimiento_id: dto.establecimiento_id,
            producto_id: dto.producto_id,
          },
        },
        create: {
          negocio_id: negocioId,
          establecimiento_id: dto.establecimiento_id,
          producto_id: dto.producto_id,
          stock_actual: nuevoStock,
        },
        update: {
          stock_actual: nuevoStock,
          actualizado_en: new Date(),
        },
      });

      await tx.movimientos_inventario.create({
        data: {
          negocio_id: negocioId,
          establecimiento_id: dto.establecimiento_id,
          producto_id: dto.producto_id,
          tipo_movimiento: dto.tipo_movimiento,
          cantidad: delta,
          stock_resultante: nuevoStock,
          usuario_id: usuarioId,
          notas: dto.notas ?? 'Ajuste manual de inventario',
        },
      });

      return actualizado;
    });
  }

  async listarKardex(
    negocioId: string,
    establecimientoId: string,
    productoId?: string,
    pagina = 1,
    limite = 30,
  ) {
    const skip = (pagina - 1) * limite;
    return this.prisma.withRls(async (tx) => {
      const where: Prisma.movimientos_inventarioWhereInput = {
        negocio_id: negocioId,
        establecimiento_id: establecimientoId,
        ...(productoId ? { producto_id: productoId } : {}),
      };
      const [datos, total] = await Promise.all([
        tx.movimientos_inventario.findMany({
          where,
          orderBy: { creado_en: 'desc' },
          skip,
          take: limite,
          include: {
            productos: { select: { id: true, nombre: true, sku: true } },
            usuarios: { select: { id: true, nombre_completo: true } },
          },
        }),
        tx.movimientos_inventario.count({ where }),
      ]);
      return { datos, total, pagina, limite };
    });
  }

  async listarCompras(
    negocioId: string,
    establecimientoId?: string,
    pagina = 1,
    limite = 20,
  ) {
    const skip = (pagina - 1) * limite;
    return this.prisma.withRls(async (tx) => {
      const where: Prisma.compras_stockWhereInput = {
        negocio_id: negocioId,
        ...(establecimientoId ? { establecimiento_id: establecimientoId } : {}),
      };
      const [datos, total] = await Promise.all([
        tx.compras_stock.findMany({
          where,
          orderBy: { creado_en: 'desc' },
          skip,
          take: limite,
          include: {
            proveedores: { select: { id: true, nombre: true } },
            establecimientos: { select: { id: true, nombre: true } },
            _count: { select: { detalle_compras_stock: true } },
          },
        }),
        tx.compras_stock.count({ where }),
      ]);
      return { datos, total, pagina, limite };
    });
  }

  async obtenerCompra(negocioId: string, id: string) {
    return this.prisma.withRls(async (tx) => {
      const compra = await tx.compras_stock.findFirst({
        where: { id, negocio_id: negocioId },
        include: {
          proveedores: { select: { id: true, nombre: true, telefono: true } },
          establecimientos: { select: { id: true, nombre: true } },
          detalle_compras_stock: {
            include: {
              productos: { select: { id: true, nombre: true, sku: true } },
            },
          },
        },
      });
      if (!compra) throw new NotFoundException('Compra no encontrada');
      return compra;
    });
  }
}
