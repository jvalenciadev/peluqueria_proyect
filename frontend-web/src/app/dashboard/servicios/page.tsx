'use client';

import * as React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, SlidersHorizontal } from 'lucide-react';
import { serviciosApi } from '@/features/servicios/api/servicios.api';
import { useSessionStore } from '@/core/infrastructure/state/session-store';
import { extractErrorMessage } from '@/core/infrastructure/http/api-envelope';
import { ServiceLedger } from '@/shared/ui/service-ledger';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Button } from '@/shared/ui/button';
import { Input, Select, FieldLabel } from '@/shared/ui/input';
import { Dialog, DialogContent, DialogTrigger } from '@/shared/ui/dialog';
import { LoadingLedger, ErrorBanner, EmptyState } from '@/shared/ui/data-state';

export default function ServiciosDashboardPage() {
  const queryClient = useQueryClient();
  const estId = useSessionStore((s) => s.activeEstablecimientoId);
  const [open, setOpen] = React.useState(false);
  const [openCat, setOpenCat] = React.useState(false);
  const [openOverride, setOpenOverride] = React.useState(false);

  const [nombre, setNombre] = React.useState('');
  const [descripcion, setDescripcion] = React.useState('');
  const [precio, setPrecio] = React.useState('50');
  const [duracion, setDuracion] = React.useState('30');
  const [catId, setCatId] = React.useState('');

  const [catNombre, setCatNombre] = React.useState('');
  const [overrideSrvId, setOverrideSrvId] = React.useState('');
  const [overridePrecio, setOverridePrecio] = React.useState('75');
  const [overrideDuracion, setOverrideDuracion] = React.useState('40');
  const [errMsg, setErrMsg] = React.useState<string | null>(null);

  const { data: categorias } = useQuery({
    queryKey: ['servicios', 'categorias'],
    queryFn: () => serviciosApi.listarCategorias(),
  });

  const { data: servicios, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['servicios'],
    queryFn: () => serviciosApi.listarServicios(),
  });

  const crearMutation = useMutation({
    mutationFn: () =>
      serviciosApi.crearServicio({
        categoria_id: catId || undefined,
        nombre,
        descripcion: descripcion || undefined,
        precio_base: Number(precio),
        duracion_base_min: Number(duracion),
      }),
    onSuccess: () => {
      setOpen(false);
      setNombre('');
      setDescripcion('');
      void queryClient.invalidateQueries({ queryKey: ['servicios'] });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  const crearCatMutation = useMutation({
    mutationFn: () => serviciosApi.crearCategoria({ nombre: catNombre }),
    onSuccess: () => {
      setOpenCat(false);
      setCatNombre('');
      void queryClient.invalidateQueries({ queryKey: ['servicios', 'categorias'] });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  const overrideMutation = useMutation({
    mutationFn: () =>
      serviciosApi.overrideEstablecimiento(overrideSrvId, estId!, {
        precio_personalizado: Number(overridePrecio),
        duracion_personalizada_min: Number(overrideDuracion),
        esta_activo: true,
      }),
    onSuccess: () => {
      setOpenOverride(false);
      void queryClient.invalidateQueries({ queryKey: ['servicios'] });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#D9CFC0] pb-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A67C46]">
            Carta de Sastrería &amp; Tarifas
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#181411]">
            Catálogo de Servicios
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Dialog open={openCat} onOpenChange={setOpenCat}>
            <DialogTrigger asChild>
              <Button variant="outline">Nueva Categoría</Button>
            </DialogTrigger>
            <DialogContent title="Crear Categoría de Servicio">
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  crearCatMutation.mutate();
                }}
              >
                <div>
                  <FieldLabel>Nombre</FieldLabel>
                  <Input
                    required
                    placeholder="Tratamientos Capilares"
                    value={catNombre}
                    onChange={(e) => setCatNombre(e.target.value)}
                  />
                </div>
                <Button type="submit" className="w-full" loading={crearCatMutation.isPending}>
                  Guardar Categoría
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          {estId ? (
            <Dialog open={openOverride} onOpenChange={setOpenOverride}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <SlidersHorizontal className="h-4 w-4" />
                  Tarifa Sucursal
                </Button>
              </DialogTrigger>
              <DialogContent title="Override de Tarifa en Sucursal">
                <form
                  className="space-y-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    overrideMutation.mutate();
                  }}
                >
                  <div>
                    <FieldLabel>Servicio</FieldLabel>
                    <Select
                      required
                      value={overrideSrvId}
                      onChange={(e) => setOverrideSrvId(e.target.value)}
                    >
                      <option value="">Selecciona servicio...</option>
                      {(servicios ?? []).map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nombre}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <FieldLabel>Precio sucursal (BOB)</FieldLabel>
                      <Input
                        type="number"
                        required
                        value={overridePrecio}
                        onChange={(e) => setOverridePrecio(e.target.value)}
                      />
                    </div>
                    <div>
                      <FieldLabel>Duración (min)</FieldLabel>
                      <Input
                        type="number"
                        required
                        value={overrideDuracion}
                        onChange={(e) => setOverrideDuracion(e.target.value)}
                      />
                    </div>
                  </div>
                  <Button type="submit" className="w-full" loading={overrideMutation.isPending}>
                    Aplicar Tarifa Especial
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          ) : null}

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="secondary">
                <Plus className="h-4 w-4" />
                Nuevo Servicio
              </Button>
            </DialogTrigger>
            <DialogContent title="Agregar Servicio al Catálogo">
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  crearMutation.mutate();
                }}
              >
                <div>
                  <FieldLabel>Categoría</FieldLabel>
                  <Select required value={catId} onChange={(e) => setCatId(e.target.value)}>
                    <option value="">Selecciona una categoría...</option>
                    {(categorias ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <FieldLabel>Nombre del servicio</FieldLabel>
                  <Input required value={nombre} onChange={(e) => setNombre(e.target.value)} />
                </div>
                <div>
                  <FieldLabel>Descripción</FieldLabel>
                  <Input
                    value={descripcion}
                    onChange={(e) => setDescripcion(e.target.value)}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <FieldLabel>Precio base (BOB)</FieldLabel>
                    <Input
                      type="number"
                      required
                      value={precio}
                      onChange={(e) => setPrecio(e.target.value)}
                    />
                  </div>
                  <div>
                    <FieldLabel>Duración (min)</FieldLabel>
                    <Input
                      type="number"
                      required
                      value={duracion}
                      onChange={(e) => setDuracion(e.target.value)}
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full" loading={crearMutation.isPending}>
                  Guardar Servicio
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {errMsg ? <ErrorBanner error={new Error(errMsg)} /> : null}
      {isError ? <ErrorBanner error={error} onRetry={() => void refetch()} /> : null}

      <Card>
        <CardHeader>
          <CardTitle>Servicios Registrados</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <LoadingLedger label="Cargando carta de servicios..." />
          ) : !servicios || servicios.length === 0 ? (
            <EmptyState
              title="Sin servicios"
              description="Crea los servicios principales de tu peluquería o barbería."
            />
          ) : (
            <ServiceLedger
              items={servicios.map((s) => ({
                id: s.id,
                nombre: s.nombre,
                descripcion: s.descripcion,
                duracionMin: s.duracion_base_min,
                precio: s.precio_base,
              }))}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
