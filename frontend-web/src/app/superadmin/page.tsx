'use client';

import { useQuery } from '@tanstack/react-query';
import { superadminApi } from '@/features/superadmin/api/superadmin.api';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { LoadingLedger, ErrorBanner } from '@/shared/ui/data-state';

export default function SuperAdminMetricasPage() {
  const { data: metricas, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['superadmin', 'metricas'],
    queryFn: () => superadminApi.metricas(),
  });

  return (
    <div className="space-y-6">
      <div className="border-b border-[#D9CFC0] pb-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A67C46]">
          Gobierno Macro de Plataforma
        </p>
        <h1 className="font-display mt-1 text-3xl font-semibold text-[#181411]">
          Métricas Globales SaaS
        </h1>
      </div>

      {isLoading ? (
        <LoadingLedger label="Calculando métricas globales..." />
      ) : isError ? (
        <ErrorBanner error={error} onRetry={() => void refetch()} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(metricas ?? {}).map(([key, val]) => (
            <Card key={key}>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-sans uppercase tracking-wider text-[#5E554B]">
                  {key.replaceAll('_', ' ')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-mono-tabular text-2xl font-bold text-[#181411]">
                  {typeof val === 'object' ? JSON.stringify(val) : String(val)}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
