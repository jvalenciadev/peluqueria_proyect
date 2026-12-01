'use client';

import * as React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { superadminApi, type NegocioSuperadmin } from '@/features/superadmin/api/superadmin.api';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';
import { Input, FieldLabel } from '@/shared/ui/input';
import { Dialog, DialogContent } from '@/shared/ui/dialog';
import { LoadingLedger, ErrorBanner } from '@/shared/ui/data-state';

export default function SuperAdminNegociosPage() {
  const queryClient = useQueryClient();
  const [cuotaTarget, setCuotaTarget] = React.useState<NegocioSuperadmin | null>(null);
  const [extraEst, setExtraEst] = React.useState('2');
  const [extraEmp, setExtraEmp] = React.useState('5');
  const [extraProd, setExtraProd] = React.useState('100');

  const { data: negocios, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['superadmin', 'negocios'],
    queryFn: () => superadminApi.negocios(),
  });

  const estadoMutation = useMutation({
    mutationFn: ({ id, estado }: { id: string; estado: 'ACTIVO' | 'SUSPENDIDO' }) =>
      superadminApi.cambiarEstadoNegocio(id, estado),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['superadmin', 'negocios'] });
    },
  });

  const cuotasMutation = useMutation({
    mutationFn: () =>
      superadminApi.extraCuotas(cuotaTarget!.id, {
        extra_establecimientos: Number(extraEst),
        extra_empleados: Number(extraEmp),
        extra_productos: Number(extraProd),
      }),
    onSuccess: () => {
      setCuotaTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['superadmin', 'negocios'] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="border-b border-[#D9CFC0] pb-4">
        <h1 className="font-display text-3xl font-semibold text-[#181411]">
          Tenants &amp; Negocios Registrados
        </h1>
      </div>

      {isLoading ? (
        <LoadingLedger label="Cargando negocios..." />
      ) : isError ? (
        <ErrorBanner error={error} onRetry={() => void refetch()} />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Listado Multi-Tenant ({negocios?.length ?? 0})</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-[#ECE5D8]">
            {(negocios ?? []).map((n) => (
              <div
                key={n.id}
                className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-medium text-[#181411]">{n.nombre}</p>
                  <p className="font-mono-tabular text-xs text-[#5E554B]">
                    {n.slug} · {n.id}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={n.estado === 'ACTIVO' ? 'open' : 'danger'}>
                    {n.estado}
                  </Badge>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setCuotaTarget(n)}
                  >
                    Extra Cuotas
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      estadoMutation.mutate({
                        id: n.id,
                        estado: n.estado === 'ACTIVO' ? 'SUSPENDIDO' : 'ACTIVO',
                      })
                    }
                  >
                    {n.estado === 'ACTIVO' ? 'Suspender' : 'Activar'}
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Dialog
        open={Boolean(cuotaTarget)}
        onOpenChange={(o) => !o && setCuotaTarget(null)}
      >
        <DialogContent title={`Extra Cuotas — ${cuotaTarget?.nombre ?? ''}`}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              cuotasMutation.mutate();
            }}
          >
            <div className="grid grid-cols-3 gap-3">
              <div>
                <FieldLabel>Sucursales</FieldLabel>
                <Input
                  type="number"
                  value={extraEst}
                  onChange={(e) => setExtraEst(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Empleados</FieldLabel>
                <Input
                  type="number"
                  value={extraEmp}
                  onChange={(e) => setExtraEmp(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Productos</FieldLabel>
                <Input
                  type="number"
                  value={extraProd}
                  onChange={(e) => setExtraProd(e.target.value)}
                />
              </div>
            </div>
            <Button type="submit" className="w-full" loading={cuotasMutation.isPending}>
              Guardar Cuotas Extra
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
