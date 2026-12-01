'use client';

import * as React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { comisionesApi } from '@/features/comisiones/api/comisiones.api';
import { empleadosApi } from '@/features/empleados/api/empleados.api';
import { extractErrorMessage } from '@/core/infrastructure/http/api-envelope';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Button } from '@/shared/ui/button';
import { Input, Select, FieldLabel } from '@/shared/ui/input';
import { LoadingLedger, ErrorBanner } from '@/shared/ui/data-state';

export default function ComisionesDashboardPage() {
  const queryClient = useQueryClient();
  const [empId, setEmpId] = React.useState('');
  const [pctServicio, setPctServicio] = React.useState('50.00');
  const [pctProducto, setPctProducto] = React.useState('10.00');
  const [errMsg, setErrMsg] = React.useState<string | null>(null);

  const { data: empleados } = useQuery({
    queryKey: ['empleados'],
    queryFn: () => empleadosApi.listar(),
  });

  const { data: comisiones, isLoading } = useQuery({
    queryKey: ['comisiones'],
    queryFn: () => comisionesApi.listarComisiones(),
  });

  const { data: liquidaciones } = useQuery({
    queryKey: ['comisiones', 'liquidaciones'],
    queryFn: () => comisionesApi.listarLiquidaciones(),
  });

  const guardarReglaMutation = useMutation({
    mutationFn: () =>
      comisionesApi.configurarRegla(empId, {
        porcentaje_servicio: pctServicio,
        porcentaje_producto: pctProducto,
      }),
    onSuccess: () => {
      setErrMsg(null);
      void queryClient.invalidateQueries({ queryKey: ['comisiones'] });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div className="border-b border-[#D9CFC0] pb-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A67C46]">
          Liquidación de Especialistas
        </p>
        <h1 className="font-display mt-1 text-3xl font-semibold text-[#181411]">
          Comisiones &amp; Reglas
        </h1>
      </div>

      {errMsg ? <ErrorBanner error={new Error(errMsg)} /> : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Configurar Regla por Barbero</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!empId) return;
                guardarReglaMutation.mutate();
              }}
            >
              <div>
                <FieldLabel>Barbero</FieldLabel>
                <Select required value={empId} onChange={(e) => setEmpId(e.target.value)}>
                  <option value="">Selecciona barbero...</option>
                  {(empleados ?? []).map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nombre_publico}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel>% Servicios</FieldLabel>
                  <Input
                    value={pctServicio}
                    onChange={(e) => setPctServicio(e.target.value)}
                    className="font-mono-tabular"
                  />
                </div>
                <div>
                  <FieldLabel>% Productos</FieldLabel>
                  <Input
                    value={pctProducto}
                    onChange={(e) => setPctProducto(e.target.value)}
                    className="font-mono-tabular"
                  />
                </div>
              </div>
              <Button
                type="submit"
                className="w-full"
                loading={guardarReglaMutation.isPending}
              >
                Guardar Porcentaje
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>
              Comisiones Generadas ({comisiones?.length ?? 0}) · Liquidaciones (
              {liquidaciones?.length ?? 0})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <LoadingLedger label="Cargando comisiones..." />
            ) : !comisiones || comisiones.length === 0 ? (
              <p className="text-xs text-[#5E554B]">
                No hay comisiones registradas en este periodo.
              </p>
            ) : (
              <div className="divide-y divide-[#ECE5D8]">
                {comisiones.slice(0, 12).map((c, idx) => (
                  <div key={String(c.id ?? idx)} className="flex justify-between py-2.5 text-xs">
                    <span className="font-medium text-[#181411]">
                      {String(c.estado ?? 'PENDIENTE')}
                    </span>
                    <span className="font-mono-tabular font-semibold">
                      Bs {Number(c.monto_comision ?? 0).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
