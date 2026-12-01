import { httpClient } from '@/core/infrastructure/http/axios-client';
import { API_ENDPOINTS } from '@/core/infrastructure/http/endpoints';
import { extractList, type PaginatedPayload } from '@/core/infrastructure/http/api-envelope';

export interface CategoriaProducto {
  id: string;
  nombre: string;
  descripcion?: string | null;
}

export interface ProductoItem {
  id: string;
  categoria_id?: string | null;
  nombre: string;
  sku: string;
  precio_costo: string | number;
  precio_venta: string | number;
  controla_stock: boolean;
  esta_activo?: boolean;
  stock_actual?: number;
  inventario_establecimiento?: Array<{ stock_actual: number; stock_minimo?: number }>;
}

export interface ProveedorItem {
  id: string;
  nombre: string;
  telefono?: string | null;
  nit?: string | null;
}

export interface KardexMovimiento {
  id: string;
  tipo_movimiento: string;
  cantidad: number;
  stock_resultante?: number;
  saldo_posterior?: number;
  notas?: string | null;
  creado_en: string;
  productos?: { nombre: string; sku: string };
}

export const inventarioApi = {
  listarCategorias() {
    return httpClient.get<CategoriaProducto[]>(API_ENDPOINTS.inventario.categorias);
  },
  crearCategoria(body: { nombre: string; descripcion?: string }) {
    return httpClient.post<CategoriaProducto>(
      API_ENDPOINTS.inventario.categorias,
      body,
    );
  },
  listarProductos(establecimiento_id?: string) {
    return httpClient.get<ProductoItem[]>(API_ENDPOINTS.inventario.productos, {
      params: establecimiento_id ? { establecimiento_id } : undefined,
    });
  },
  crearProducto(body: {
    categoria_id?: string;
    nombre: string;
    sku: string;
    precio_costo: string;
    precio_venta: string;
    controla_stock: boolean;
  }) {
    return httpClient.post<ProductoItem>(API_ENDPOINTS.inventario.productos, body);
  },
  listarProveedores() {
    return httpClient.get<ProveedorItem[]>(API_ENDPOINTS.inventario.proveedores);
  },
  crearProveedor(body: { nombre: string; telefono?: string; nit?: string }) {
    return httpClient.post<ProveedorItem>(
      API_ENDPOINTS.inventario.proveedores,
      body,
    );
  },
  registrarCompra(body: {
    establecimiento_id: string;
    proveedor_id: string;
    numero_factura: string;
    items: Array<{ producto_id: string; cantidad: number; costo_unitario: string }>;
  }) {
    return httpClient.post(API_ENDPOINTS.inventario.compras, body);
  },
  ajustarStock(body: {
    establecimiento_id: string;
    producto_id: string;
    tipo_movimiento: 'AJUSTE_POSITIVO' | 'AJUSTE_NEGATIVO';
    cantidad: number;
    notas?: string;
  }) {
    return httpClient.post(API_ENDPOINTS.inventario.ajustes, body);
  },
  async kardex(establecimiento_id: string): Promise<KardexMovimiento[]> {
    const res = await httpClient.get<
      PaginatedPayload<KardexMovimiento> | KardexMovimiento[]
    >(API_ENDPOINTS.inventario.kardex, { params: { establecimiento_id } });
    return extractList(res);
  },
};
