'use client';

import * as React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { superadminApi } from '@/features/superadmin/api/superadmin.api';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';
import { Input, FieldLabel } from '@/shared/ui/input';
import { LoadingLedger } from '@/shared/ui/data-state';

export default function SuperAdminAuditoriaPage() {
  const queryClient = useQueryClient();
  const [negocioId, setNegocioId] = React.useState('a0000000-0000-0000-0000-000000000001');

  const { data: logs, isLoading } = useQuery({
    queryKey: ['superadmin', 'auditoria', negocioId],
    queryFn: () => superadminApi.auditoria(negocioId || undefined),
    enabled: Boolean(negocioId),
  });

  const { data: outbox } = useQuery({
    queryKey: ['superadmin', 'outbox'],
    queryFn: () => superadminApi.outboxPendientes(50),
  });

  const procesarOutbox = useMutation({
    mutationFn: (id: string) => superadminApi.marcarOutboxProcesado(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['superadmin', 'outbox'] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="border-b border-[#D9CFC0] pb-4">
        <h1 className="font-display text-3xl font-semibold text-[#181411]">
          Auditoría JSONB &amp; Cola Outbox
        </h1>
      </div>

      <div className="max-w-md">
        <FieldLabel>Filtrar auditoría por Negocio UUID (X-Business-Id)</FieldLabel>
        <Input
          value={negocioId}
          onChange={(e) => setNegocioId(e.target.value)}
          className="font-mono-tabular text-xs"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Logs de Auditoría ({logs?.length ?? 0})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {isLoading ? (
              <LoadingLedger label="Consultando auditoría..." />
            ) : (
              (logs ?? []).slice(0, 15).map((log) => (
                <div
                  key={log.id}
                  className="rounded-sm border border-[#ECE5D8] bg-[#F6F2EA] p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular font-semibold">
                      {log.tabla_afectada}
                    </span>
                    <Badge tone="brass">{log.accion ?? log.operacion ?? 'LOG'}</Badge>
                  </div>
                  <p className="mt-1 font-mono-tabular text-[10px] text-[#5E554B]">
                    {new Date(log.creado_en).toLocaleString('es-BO')}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Eventos Outbox Pendientes ({outbox?.length ?? 0})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(outbox ?? []).slice(0, 10).map((evt) => (
              <div
                key={String(evt.id)}
                className="flex items-center justify-between rounded-sm border border-[#ECE5D8] p-3 text-xs"
              >
                <span className="font-mono-tabular">{String(evt.tipo_evento ?? evt.id)}</span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => procesarOutbox.mutate(String(evt.id))}
                >
                  Marcar procesado
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
