'use client';

import * as React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Minus, Trash2, Lock, Unlock, CreditCard } from 'lucide-react';
import { useSessionStore } from '@/core/infrastructure/state/session-store';
import { ventasCajaApi, isTurnoCajaAbierto } from '@/features/ventas-caja/api/ventas-caja.api';
import { serviciosApi } from '@/features/servicios/api/servicios.api';
import { inventarioApi } from '@/features/inventario/api/inventario.api';
import { empleadosApi } from '@/features/empleados/api/empleados.api';
import {
  TIPOS_PAGO_CLIENTE,
  LABELS_TIPO_PAGO,
  formatBob,
  toNumericAmount,
  calculateLineSubtotal,
  calculateChangeDue,
  type TipoPagoCliente,
} from '@/core/domain/money';
import { extractErrorMessage } from '@/core/infrastructure/http/api-envelope';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';
import { Input, Select, FieldLabel } from '@/shared/ui/input';
import { LoadingLedger, ErrorBanner, EmptyState } from '@/shared/ui/data-state';

interface CartLine {
  key: string;
  tipo_item: 'SERVICIO' | 'PRODUCTO';
  servicio_id?: string;
  producto_id?: string;
  empleado_id?: string;
  nombre: string;
  cantidad: number;
  precio_unitario: number;
}

export default function CajaPosPage() {
  const queryClient = useQueryClient();
  const estId = useSessionStore((s) => s.activeEstablecimientoId);

  const [montoApertura, setMontoApertura] = React.useState('200.00');
  const [montoCierre, setMontoCierre] = React.useState('250.00');
  const [cart, setCart] = React.useState<CartLine[]>([]);
  const [selectedEmpId, setSelectedEmpId] = React.useState('');
  const [tipoPago, setTipoPago] = React.useState<TipoPagoCliente>('EFECTIVO');
  const [efectivoRecibido, setEfectivoRecibido] = React.useState('');
  const [referenciaPago, setReferenciaPago] = React.useState('');
  const [gastoDesc, setGastoDesc] = React.useState('');
  const [gastoMonto, setGastoMonto] = React.useState('');
  const [errMsg, setErrMsg] = React.useState<string | null>(null);

  const { data: turno, isLoading } = useQuery({
    queryKey: ['caja', 'actual', estId],
    queryFn: () => ventasCajaApi.turnoActual(estId!),
    enabled: Boolean(estId),
  });

  const { data: servicios } = useQuery({
    queryKey: ['servicios'],
    queryFn: () => serviciosApi.listarServicios(),
  });

  const { data: productos } = useQuery({
    queryKey: ['inventario', 'productos', estId],
    queryFn: () => inventarioApi.listarProductos(estId!),
    enabled: Boolean(estId),
  });

  const { data: empleados } = useQuery({
    queryKey: ['empleados'],
    queryFn: () => empleadosApi.listar(),
  });

  const { data: ordenes } = useQuery({
    queryKey: ['ventas', 'ordenes', estId],
    queryFn: () => ventasCajaApi.listarOrdenes(estId!),
    enabled: Boolean(estId),
  });

  const { data: gastos } = useQuery({
    queryKey: ['gastos', estId],
    queryFn: () => ventasCajaApi.listarGastos(estId!),
    enabled: Boolean(estId),
  });

  const abrirCajaMutation = useMutation({
    mutationFn: () =>
      ventasCajaApi.abrirCaja({
        establecimiento_id: estId!,
        monto_apertura: montoApertura,
        observaciones: 'Apertura desde POS',
      }),
    onSuccess: () => {
      setErrMsg(null);
      void queryClient.invalidateQueries({ queryKey: ['caja', 'actual', estId] });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  const cerrarCajaMutation = useMutation({
    mutationFn: () =>
      ventasCajaApi.cerrarCaja(turno!.id, {
        monto_cierre_real: montoCierre,
        observaciones: 'Cierre de turno',
      }),
    onSuccess: () => {
      setErrMsg(null);
      void queryClient.invalidateQueries({ queryKey: ['caja', 'actual', estId] });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  const cobrarMutation = useMutation({
    mutationFn: async () => {
      if (!isTurnoCajaAbierto(turno)) {
        throw new Error('Debes abrir un turno de caja antes de cobrar.');
      }
      if (!turno) throw new Error('Turno no disponible.');
      if (cart.length === 0) {
        throw new Error('Agrega al menos un servicio o producto al recibo.');
      }
      const total = cart.reduce(
        (acc, item) => acc + calculateLineSubtotal(item.cantidad, item.precio_unitario),
        0,
      );
      const orden = await ventasCajaApi.crearOrden({
        establecimiento_id: estId!,
        turno_caja_id: turno.id,
        items: cart.map((item) => ({
          tipo_item: item.tipo_item,
          servicio_id: item.servicio_id,
          producto_id: item.producto_id,
          empleado_id: item.empleado_id || undefined,
          cantidad: item.cantidad,
          precio_unitario: item.precio_unitario,
        })),
      });
      await ventasCajaApi.registrarPago(orden.id, {
        tipo_pago: tipoPago,
        monto: total,
        moneda: 'BOB',
        referencia_externa: referenciaPago || undefined,
      });
    },
    onSuccess: () => {
      setCart([]);
      setReferenciaPago('');
      setEfectivoRecibido('');
      setErrMsg(null);
      void queryClient.invalidateQueries({ queryKey: ['ventas', 'ordenes', estId] });
      void queryClient.invalidateQueries({ queryKey: ['inventario'] });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  const crearGastoMutation = useMutation({
    mutationFn: () =>
      ventasCajaApi.crearGasto({
        establecimiento_id: estId!,
        categoria: 'INSUMOS',
        monto: Number(gastoMonto),
        descripcion: gastoDesc,
      }),
    onSuccess: () => {
      setGastoDesc('');
      setGastoMonto('');
      void queryClient.invalidateQueries({ queryKey: ['gastos', estId] });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  if (!estId) {
    return (
      <EmptyState
        title="Selecciona una sucursal"
        description="Elige una sucursal en la barra superior para operar su caja."
      />
    );
  }

  const totalCarrito = cart.reduce(
    (acc, item) => acc + calculateLineSubtotal(item.cantidad, item.precio_unitario),
    0,
  );
  const cambio =
    tipoPago === 'EFECTIVO' && efectivoRecibido
      ? calculateChangeDue(totalCarrito, efectivoRecibido)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E4DDD0] pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#B08752]">
            Caja &amp; Cobros del Estudio
          </p>
          <h1 className="font-display mt-1 text-3xl font-medium text-[#161412]">
            Punto de Venta POS
          </h1>
        </div>
        <Badge tone={isTurnoCajaAbierto(turno) ? 'open' : 'neutral'}>
          {isTurnoCajaAbierto(turno) && turno
            ? `Turno Abierto · Base ${formatBob(turno.monto_apertura)}`
            : 'Caja Cerrada'}
        </Badge>
      </div>

      {errMsg ? <ErrorBanner error={new Error(errMsg)} /> : null}

      {isLoading ? (
        <LoadingLedger label="Verificando turno de caja..." />
      ) : !isTurnoCajaAbierto(turno) ? (
        <Card className="max-w-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Unlock className="h-4 w-4 text-[#B08752]" />
              Abrir Turno de Caja
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <FieldLabel>Fondo inicial en efectivo (BOB)</FieldLabel>
              <Input
                value={montoApertura}
                onChange={(e) => setMontoApertura(e.target.value)}
                className="font-mono-tabular"
              />
            </div>
            <Button
              variant="forest"
              onClick={() => abrirCajaMutation.mutate()}
              loading={abrirCajaMutation.isPending}
            >
              Abrir Caja
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Izquierda: Catálogo táctil Servicios + Productos */}
          <div className="space-y-6 lg:col-span-7">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-3">
                <CardTitle>Servicios</CardTitle>
                <Select
                  value={selectedEmpId}
                  onChange={(e) => setSelectedEmpId(e.target.value)}
                  className="h-8 w-52 text-xs"
                >
                  <option value="">Asignar barbero (opcional)</option>
                  {(empleados ?? []).map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.nombre_publico}
                    </option>
                  ))}
                </Select>
              </CardHeader>
              <CardContent className="grid gap-2.5 sm:grid-cols-2">
                {(servicios ?? []).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() =>
                      setCart((prev) => {
                        const existing = prev.find(
                          (l) => l.tipo_item === 'SERVICIO' && l.servicio_id === s.id,
                        );
                        if (existing) {
                          return prev.map((l) =>
                            l.key === existing.key
                              ? { ...l, cantidad: l.cantidad + 1 }
                              : l,
                          );
                        }
                        return [
                          ...prev,
                          {
                            key: `${s.id}-${Date.now()}`,
                            tipo_item: 'SERVICIO',
                            servicio_id: s.id,
                            empleado_id: selectedEmpId || undefined,
                            nombre: s.nombre,
                            cantidad: 1,
                            precio_unitario: toNumericAmount(s.precio_base),
                          },
                        ];
                      })
                    }
                    className="flex cursor-pointer items-center justify-between rounded-md border border-[#E4DDD0] bg-[#F7F4EE]/70 px-3.5 py-3 text-left transition-colors hover:border-[#B08752] hover:bg-[#FFFFFF]"
                  >
                    <span className="text-xs font-medium text-[#161412]">
                      {s.nombre}
                    </span>
                    <span className="font-mono-tabular text-xs font-semibold text-[#B08752]">
                      {formatBob(s.precio_base)}
                    </span>
                  </button>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Productos de Boticario</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2.5 sm:grid-cols-2">
                {(productos ?? []).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      setCart((prev) => {
                        const existing = prev.find(
                          (l) => l.tipo_item === 'PRODUCTO' && l.producto_id === p.id,
                        );
                        if (existing) {
                          return prev.map((l) =>
                            l.key === existing.key
                              ? { ...l, cantidad: l.cantidad + 1 }
                              : l,
                          );
                        }
                        return [
                          ...prev,
                          {
                            key: `${p.id}-${Date.now()}`,
                            tipo_item: 'PRODUCTO',
                            producto_id: p.id,
                            nombre: p.nombre,
                            cantidad: 1,
                            precio_unitario: toNumericAmount(p.precio_venta),
                          },
                        ];
                      })
                    }
                    className="flex cursor-pointer items-center justify-between rounded-md border border-[#E4DDD0] bg-[#F7F4EE]/70 px-3.5 py-3 text-left transition-colors hover:border-[#B08752] hover:bg-[#FFFFFF]"
                  >
                    <div>
                      <p className="text-xs font-medium text-[#161412]">{p.nombre}</p>
                      <p className="font-mono-tabular text-[10px] text-[#686056]">
                        SKU: {p.sku}
                      </p>
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold text-[#B08752]">
                      {formatBob(p.precio_venta)}
                    </span>
                  </button>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Derecha: Recibo Limpio de Terminal Boutique */}
          <div className="space-y-6 lg:col-span-5">
            <Card className="border-[#DDD5C7] shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-[#B08752]" />
                  Detalle de Cobro
                </CardTitle>
                <span className="font-mono-tabular text-xs text-[#686056]">
                  {cart.length} ítem(s)
                </span>
              </CardHeader>
              <CardContent className="space-y-4">
                {cart.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#686056]">
                    Selecciona servicios o productos para armar la orden.
                  </p>
                ) : (
                  <div className="divide-y divide-[#EFEAE0]">
                    {cart.map((line) => (
                      <div
                        key={line.key}
                        className="flex items-center justify-between gap-2 py-2.5 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-[#161412]">
                            {line.nombre}
                          </p>
                          <p className="font-mono-tabular text-[11px] text-[#686056]">
                            {formatBob(line.precio_unitario)} c/u
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setCart((prev) =>
                                prev
                                  .map((l) =>
                                    l.key === line.key
                                      ? { ...l, cantidad: l.cantidad - 1 }
                                      : l,
                                  )
                                  .filter((l) => l.cantidad > 0),
                              )
                            }
                            className="cursor-pointer rounded border border-[#E4DDD0] p-1 hover:bg-[#EFEAE0]"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="font-mono-tabular w-6 text-center font-semibold">
                            {line.cantidad}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setCart((prev) =>
                                prev.map((l) =>
                                  l.key === line.key
                                    ? { ...l, cantidad: l.cantidad + 1 }
                                    : l,
                                ),
                              )
                            }
                            className="cursor-pointer rounded border border-[#E4DDD0] p-1 hover:bg-[#EFEAE0]"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <span className="font-mono-tabular w-20 text-right font-semibold">
                          {formatBob(line.cantidad * line.precio_unitario)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setCart((prev) => prev.filter((c) => c.key !== line.key))
                          }
                          className="cursor-pointer p-1 text-[#9B362E]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-baseline justify-between border-t border-dashed border-[#E4DDD0] pt-4">
                  <span className="text-xs font-medium uppercase tracking-wider text-[#686056]">
                    Total a Cobrar
                  </span>
                  <span className="font-mono-tabular text-3xl font-semibold text-[#161412]">
                    {formatBob(totalCarrito)}
                  </span>
                </div>

                <div className="space-y-3 pt-1">
                  <FieldLabel>Método de pago</FieldLabel>
                  <div className="grid grid-cols-2 gap-1.5">
                    {TIPOS_PAGO_CLIENTE.map((tp) => (
                      <button
                        key={tp}
                        type="button"
                        onClick={() => setTipoPago(tp)}
                        className={`cursor-pointer rounded-md border px-2.5 py-2 text-[11px] font-medium transition-colors ${
                          tipoPago === tp
                            ? 'border-[#161412] bg-[#161412] text-[#F5F0E8]'
                            : 'border-[#E4DDD0] bg-[#F7F4EE] text-[#161412] hover:bg-[#EFEAE0]'
                        }`}
                      >
                        {LABELS_TIPO_PAGO[tp]}
                      </button>
                    ))}
                  </div>

                  {tipoPago === 'EFECTIVO' ? (
                    <div className="grid grid-cols-2 gap-3 rounded-md bg-[#F7F4EE] p-3">
                      <div>
                        <FieldLabel>Efectivo recibido</FieldLabel>
                        <Input
                          type="number"
                          step="0.5"
                          placeholder="0.00"
                          className="h-9 font-mono-tabular"
                          value={efectivoRecibido}
                          onChange={(e) => setEfectivoRecibido(e.target.value)}
                        />
                      </div>
                      <div className="text-right">
                        <span className="block text-xs text-[#686056]">Cambio</span>
                        <span className="font-mono-tabular text-xl font-semibold text-[#294D3E]">
                          {formatBob(cambio)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <FieldLabel hint="Opcional">Comprobante / Referencia</FieldLabel>
                      <Input
                        value={referenciaPago}
                        onChange={(e) => setReferenciaPago(e.target.value)}
                        placeholder="QR-998877"
                      />
                    </div>
                  )}

                  <Button
                    variant="forest"
                    size="lg"
                    className="w-full"
                    disabled={cart.length === 0}
                    onClick={() => cobrarMutation.mutate()}
                    loading={cobrarMutation.isPending}
                  >
                    Emitir Orden y Cobrar {formatBob(totalCarrito)}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Lock className="h-4 w-4 text-[#B08752]" />
                  Gastos &amp; Cierre de Turno
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    crearGastoMutation.mutate();
                  }}
                >
                  <Input
                    required
                    placeholder="Gasto (ej. cuchillas)"
                    value={gastoDesc}
                    onChange={(e) => setGastoDesc(e.target.value)}
                  />
                  <Input
                    required
                    type="number"
                    step="0.01"
                    placeholder="Bs"
                    className="w-24 font-mono-tabular"
                    value={gastoMonto}
                    onChange={(e) => setGastoMonto(e.target.value)}
                  />
                  <Button type="submit" variant="outline" size="md">
                    <Plus className="h-4 w-4" />
                  </Button>
                </form>

                <div className="flex items-end gap-2 border-t border-[#EFEAE0] pt-3">
                  <div className="flex-1">
                    <FieldLabel>Efectivo contado al cierre</FieldLabel>
                    <Input
                      value={montoCierre}
                      onChange={(e) => setMontoCierre(e.target.value)}
                      className="font-mono-tabular"
                    />
                  </div>
                  <Button
                    variant="danger"
                    onClick={() => cerrarCajaMutation.mutate()}
                    loading={cerrarCajaMutation.isPending}
                  >
                    Cerrar Turno
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Órdenes de Venta Recientes</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-[#EFEAE0]">
            {(ordenes ?? []).slice(0, 8).map((o) => (
              <div key={o.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <span className="font-mono-tabular font-semibold">
                    {o.numero_comprobante ?? o.numero_orden ?? o.id.slice(0, 8)}
                  </span>
                  <span className="ml-2 text-[#686056]">
                    {new Date(o.creado_en).toLocaleString('es-BO')}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={o.estado === 'ANULADA' ? 'danger' : 'open'}>
                    {o.estado}
                  </Badge>
                  <span className="font-mono-tabular font-semibold">
                    {formatBob(o.total_cobrado)}
                  </span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Gastos Registrados</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-[#EFEAE0]">
            {(gastos ?? []).slice(0, 8).map((g) => (
              <div key={g.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <span className="font-medium text-[#161412]">{g.descripcion}</span>
                  <span className="ml-2 text-[#686056]">{g.categoria}</span>
                </div>
                <span className="font-mono-tabular font-semibold text-[#9B362E]">
                  -{formatBob(g.monto)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
