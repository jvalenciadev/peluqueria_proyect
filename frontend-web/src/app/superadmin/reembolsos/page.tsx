'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fidelidadApi } from '@/features/fidelidad/api/fidelidad.api';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Button } from '@/shared/ui/button';
import { LoadingLedger } from '@/shared/ui/data-state';

export default function SuperAdminReembolsosPage() {
  const queryClient = useQueryClient();

  const { data: reembolsos, isLoading } = useQuery({
    queryKey: ['superadmin', 'reembolsos'],
    queryFn: () => fidelidadApi.reembolsosPendientes(),
  });

  const pagarMutation = useMutation({
    mutationFn: (id: string) => fidelidadApi.marcarPagado(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['superadmin', 'reembolsos'] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="border-b border-[#D9CFC0] pb-4">
        <h1 className="font-display text-3xl font-semibold text-[#181411]">
          Reembolsos Inter-Negocio (Fidelidad)
        </h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Canjes Pendientes de Liquidar</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <LoadingLedger label="Cargando reembolsos..." />
          ) : !reembolsos || reembolsos.length === 0 ? (
            <p className="text-xs text-[#5E554B]">
              No hay reembolsos pendientes de liquidación.
            </p>
          ) : (
            <div className="divide-y divide-[#ECE5D8]">
              {reembolsos.map((r) => (
                <div
                  key={String(r.id)}
                  className="flex items-center justify-between py-3 text-xs"
                >
                  <span className="font-mono-tabular">{String(r.id)}</span>
                  <Button
                    size="sm"
                    variant="forest"
                    onClick={() => pagarMutation.mutate(String(r.id))}
                  >
                    Marcar Pagado
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
