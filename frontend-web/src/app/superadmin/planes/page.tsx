'use client';

import * as React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { negocioApi } from '@/features/rbac-negocio/api/negocio.api';
import { superadminApi } from '@/features/superadmin/api/superadmin.api';
import { formatUsd } from '@/core/domain/money';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Button } from '@/shared/ui/button';
import { Input, FieldLabel } from '@/shared/ui/input';
import { LoadingLedger } from '@/shared/ui/data-state';

export default function SuperAdminPlanesPage() {
  const queryClient = useQueryClient();
  const [codigo, setCodigo] = React.useState('');
  const [nombre, setNombre] = React.useState('');
  const [precio, setPrecio] = React.useState('49');

  const { data: planes, isLoading } = useQuery({
    queryKey: ['suscripciones', 'planes'],
    queryFn: () => negocioApi.planesPublicos(),
  });

  const crearPlanMutation = useMutation({
    mutationFn: () =>
      superadminApi.crearPlan({
        codigo: codigo.toUpperCase(),
        nombre,
        precio_mensual: Number(precio),
        precio_anual: Number(precio) * 10,
        moneda: 'USD',
        max_establecimientos: 5,
        max_empleados: 25,
      }),
    onSuccess: () => {
      setCodigo('');
      setNombre('');
      void queryClient.invalidateQueries({ queryKey: ['suscripciones', 'planes'] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="border-b border-[#D9CFC0] pb-4">
        <h1 className="font-display text-3xl font-semibold text-[#181411]">
          Planes de Suscripción SaaS
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Nuevo Plan</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                crearPlanMutation.mutate();
              }}
            >
              <div>
                <FieldLabel>Código</FieldLabel>
                <Input
                  required
                  placeholder="ATELIER_PRO"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Nombre</FieldLabel>
                <Input
                  required
                  placeholder="Plan Atelier Pro"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Precio mensual (USD)</FieldLabel>
                <Input
                  required
                  type="number"
                  value={precio}
                  onChange={(e) => setPrecio(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" loading={crearPlanMutation.isPending}>
                Crear Plan
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
          {isLoading ? (
            <LoadingLedger label="Cargando planes..." />
          ) : (
            (planes ?? []).map((p) => (
              <Card key={p.id}>
                <CardHeader>
                  <p className="font-mono-tabular text-[11px] text-[#A67C46]">
                    {p.codigo}
                  </p>
                  <CardTitle>{p.nombre}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-mono-tabular text-2xl font-bold text-[#181411]">
                    {formatUsd(p.precio_mensual)} / mes
                  </p>
                  <p className="mt-2 text-xs text-[#5E554B]">
                    Límites: {p.max_establecimientos ?? '∞'} sucursales ·{' '}
                    {p.max_empleados ?? '∞'} empleados
                  </p>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
