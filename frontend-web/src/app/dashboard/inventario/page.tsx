'use client';

import * as React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, ArrowDownUp, Truck } from 'lucide-react';
import { useSessionStore } from '@/core/infrastructure/state/session-store';
import { inventarioApi } from '@/features/inventario/api/inventario.api';
import { formatBob } from '@/core/domain/money';
import { extractErrorMessage } from '@/core/infrastructure/http/api-envelope';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';
import { Input, Select, FieldLabel } from '@/shared/ui/input';
import { Dialog, DialogContent, DialogTrigger } from '@/shared/ui/dialog';
import { LoadingLedger, ErrorBanner, EmptyState } from '@/shared/ui/data-state';

export default function InventarioDashboardPage() {
  const queryClient = useQueryClient();
  const estId = useSessionStore((s) => s.activeEstablecimientoId);
  const [openProd, setOpenProd] = React.useState(false);
  const [openAjuste, setOpenAjuste] = React.useState(false);
  const [openCompra, setOpenCompra] = React.useState(false);
  const [nombre, setNombre] = React.useState('');
  const [sku, setSku] = React.useState('');
  const [costo, setCosto] = React.useState('35.00');
  const [venta, setVenta] = React.useState('70.00');
  const [catId, setCatId] = React.useState('');

  const [ajusteProdId, setAjusteProdId] = React.useState('');
  const [ajusteTipo, setAjusteTipo] = React.useState<'AJUSTE_POSITIVO' | 'AJUSTE_NEGATIVO'>('AJUSTE_POSITIVO');
  const [ajusteCant, setAjusteCant] = React.useState('1');
  const [ajusteNotas, setAjusteNotas] = React.useState('');

  const [provId, setProvId] = React.useState('');
  const [compraProdId, setCompraProdId] = React.useState('');
  const [compraCant, setCompraCant] = React.useState('10');
  const [compraCosto, setCompraCosto] = React.useState('35.00');
  const [compraFactura, setCompraFactura] = React.useState('');
  const [errMsg, setErrMsg] = React.useState<string | null>(null);

  const { data: categorias } = useQuery({
    queryKey: ['inventario', 'categorias'],
    queryFn: () => inventarioApi.listarCategorias(),
  });

  const { data: proveedores } = useQuery({
    queryKey: ['inventario', 'proveedores'],
    queryFn: () => inventarioApi.listarProveedores(),
  });

  const { data: productos, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['inventario', 'productos', estId],
    queryFn: () => inventarioApi.listarProductos(estId ?? undefined),
  });

  const { data: kardex } = useQuery({
    queryKey: ['inventario', 'kardex', estId],
    queryFn: () => inventarioApi.kardex(estId!),
    enabled: Boolean(estId),
  });

  const crearProdMutation = useMutation({
    mutationFn: () =>
      inventarioApi.crearProducto({
        categoria_id: catId || undefined,
        nombre,
        sku,
        precio_costo: costo,
        precio_venta: venta,
        controla_stock: true,
      }),
    onSuccess: () => {
      setOpenProd(false);
      setNombre('');
      setSku('');
      void queryClient.invalidateQueries({ queryKey: ['inventario'] });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  const ajustarMutation = useMutation({
    mutationFn: () =>
      inventarioApi.ajustarStock({
        establecimiento_id: estId!,
        producto_id: ajusteProdId,
        tipo_movimiento: ajusteTipo,
        cantidad: Number(ajusteCant),
        notas: ajusteNotas || undefined,
      }),
    onSuccess: () => {
      setOpenAjuste(false);
      setAjusteNotas('');
      void queryClient.invalidateQueries({ queryKey: ['inventario'] });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  const compraMutation = useMutation({
    mutationFn: () =>
      inventarioApi.registrarCompra({
        establecimiento_id: estId!,
        proveedor_id: provId,
        numero_factura: compraFactura || `FAC-${Date.now()}`,
        items: [
          {
            producto_id: compraProdId,
            cantidad: Number(compraCant),
            costo_unitario: compraCosto,
          },
        ],
      }),
    onSuccess: () => {
      setOpenCompra(false);
      setCompraFactura('');
      void queryClient.invalidateQueries({ queryKey: ['inventario'] });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#D9CFC0] pb-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A67C46]">
            Stock, Compras &amp; Kárdex
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#181411]">
            Inventario del Estudio
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {estId ? (
            <>
              <Dialog open={openCompra} onOpenChange={setOpenCompra}>
                <DialogTrigger asChild>
                  <Button variant="outline">
                    <Truck className="h-4 w-4" />
                    Ingreso Compra
                  </Button>
                </DialogTrigger>
                <DialogContent title="Registrar Compra de Stock (ENTRADA)">
                  <form
                    className="space-y-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      compraMutation.mutate();
                    }}
                  >
                    <div>
                      <FieldLabel>Proveedor</FieldLabel>
                      <Select
                        required
                        value={provId}
                        onChange={(e) => setProvId(e.target.value)}
                      >
                        <option value="">Selecciona proveedor...</option>
                        {(proveedores ?? []).map((pr) => (
                          <option key={pr.id} value={pr.id}>
                            {pr.nombre}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <FieldLabel>Producto</FieldLabel>
                      <Select
                        required
                        value={compraProdId}
                        onChange={(e) => setCompraProdId(e.target.value)}
                      >
                        <option value="">Selecciona producto...</option>
                        {(productos ?? []).map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nombre}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <FieldLabel>Factura</FieldLabel>
                        <Input
                          placeholder="FAC-001"
                          value={compraFactura}
                          onChange={(e) => setCompraFactura(e.target.value)}
                        />
                      </div>
                      <div>
                        <FieldLabel>Cantidad</FieldLabel>
                        <Input
                          type="number"
                          min={1}
                          required
                          value={compraCant}
                          onChange={(e) => setCompraCant(e.target.value)}
                        />
                      </div>
                      <div>
                        <FieldLabel>Costo unit.</FieldLabel>
                        <Input
                          required
                          value={compraCosto}
                          onChange={(e) => setCompraCosto(e.target.value)}
                        />
                      </div>
                    </div>
                    <Button type="submit" className="w-full" loading={compraMutation.isPending}>
                      Confirmar Ingreso
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>

              <Dialog open={openAjuste} onOpenChange={setOpenAjuste}>
                <DialogTrigger asChild>
                  <Button variant="outline">
                    <ArrowDownUp className="h-4 w-4" />
                    Ajuste Stock
                  </Button>
                </DialogTrigger>
                <DialogContent title="Ajuste Manual de Inventario">
                  <form
                    className="space-y-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      ajustarMutation.mutate();
                    }}
                  >
                    <div>
                      <FieldLabel>Producto</FieldLabel>
                      <Select
                        required
                        value={ajusteProdId}
                        onChange={(e) => setAjusteProdId(e.target.value)}
                      >
                        <option value="">Selecciona producto...</option>
                        {(productos ?? []).map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nombre} ({p.sku})
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <FieldLabel>Tipo</FieldLabel>
                        <Select
                          value={ajusteTipo}
                          onChange={(e) =>
                            setAjusteTipo(
                              e.target.value as 'AJUSTE_POSITIVO' | 'AJUSTE_NEGATIVO',
                            )
                          }
                        >
                          <option value="AJUSTE_POSITIVO">Entrada (+)</option>
                          <option value="AJUSTE_NEGATIVO">Salida (-)</option>
                        </Select>
                      </div>
                      <div>
                        <FieldLabel>Cantidad</FieldLabel>
                        <Input
                          type="number"
                          min={1}
                          required
                          value={ajusteCant}
                          onChange={(e) => setAjusteCant(e.target.value)}
                        />
                      </div>
                    </div>
                    <div>
                      <FieldLabel>Motivo / Notas</FieldLabel>
                      <Input
                        value={ajusteNotas}
                        onChange={(e) => setAjusteNotas(e.target.value)}
                        placeholder="Uso interno en sillón"
                      />
                    </div>
                    <Button type="submit" className="w-full" loading={ajustarMutation.isPending}>
                      Registrar Movimiento
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </>
          ) : null}

          <Dialog open={openProd} onOpenChange={setOpenProd}>
            <DialogTrigger asChild>
              <Button variant="secondary">
                <Plus className="h-4 w-4" />
                Nuevo Producto
              </Button>
            </DialogTrigger>
            <DialogContent title="Registrar Producto">
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  crearProdMutation.mutate();
                }}
              >
                <div>
                  <FieldLabel>Categoría</FieldLabel>
                  <Select value={catId} onChange={(e) => setCatId(e.target.value)}>
                    <option value="">Sin categoría</option>
                    {(categorias ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <FieldLabel>Nombre</FieldLabel>
                    <Input required value={nombre} onChange={(e) => setNombre(e.target.value)} />
                  </div>
                  <div>
                    <FieldLabel>SKU</FieldLabel>
                    <Input required value={sku} onChange={(e) => setSku(e.target.value)} />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <FieldLabel>Precio costo</FieldLabel>
                    <Input required value={costo} onChange={(e) => setCosto(e.target.value)} />
                  </div>
                  <div>
                    <FieldLabel>Precio venta</FieldLabel>
                    <Input required value={venta} onChange={(e) => setVenta(e.target.value)} />
                  </div>
                </div>
                <Button type="submit" className="w-full" loading={crearProdMutation.isPending}>
                  Guardar Producto
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {errMsg ? <ErrorBanner error={new Error(errMsg)} /> : null}
      {isError ? <ErrorBanner error={error} onRetry={() => void refetch()} /> : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Catálogo de Productos</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <LoadingLedger label="Cargando productos..." />
            ) : !productos || productos.length === 0 ? (
              <EmptyState
                title="Sin productos"
                description="Registra ceras, pomadas y tratamientos para vender en POS."
              />
            ) : (
              <div className="divide-y divide-[#ECE5D8]">
                {productos.map((p) => {
                  const stock =
                    p.inventario_establecimiento?.[0]?.stock_actual ??
                    p.stock_actual;
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-[#181411]">{p.nombre}</p>
                        <p className="font-mono-tabular text-xs text-[#5E554B]">
                          SKU: {p.sku} · Costo {formatBob(p.precio_costo)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {stock !== undefined ? (
                          <Badge tone={stock <= 5 ? 'danger' : 'open'}>
                            Stock {stock}
                          </Badge>
                        ) : null}
                        <span className="font-mono-tabular font-semibold">
                          {formatBob(p.precio_venta)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Kárdex de Movimientos</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-[#ECE5D8]">
            {!kardex || kardex.length === 0 ? (
              <p className="py-4 text-xs text-[#5E554B]">
                No hay movimientos registrados para esta sucursal.
              </p>
            ) : (
              kardex.slice(0, 15).map((mov) => (
                <div key={mov.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <p className="font-medium text-[#181411]">
                      {mov.productos?.nombre ?? 'Producto'}
                    </p>
                    <p className="text-[11px] text-[#5E554B]">
                      {mov.tipo_movimiento} · {mov.notas ?? ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono-tabular font-semibold text-[#181411]">
                      {mov.cantidad} u.
                    </span>
                    {(mov.stock_resultante ?? mov.saldo_posterior) !== undefined ? (
                      <p className="font-mono-tabular text-[10px] text-[#5E554B]">
                        Saldo: {mov.stock_resultante ?? mov.saldo_posterior}
                      </p>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
