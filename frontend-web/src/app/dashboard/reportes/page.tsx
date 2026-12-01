'use client';

import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { reportesApi } from '@/features/reportes/api/reportes.api';
import { useSessionStore } from '@/core/infrastructure/state/session-store';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { LoadingLedger } from '@/shared/ui/data-state';

export default function ReportesDashboardPage() {
  const estId = useSessionStore((s) => s.activeEstablecimientoId);

  const { data: ocupacion, isLoading } = useQuery({
    queryKey: ['reportes', 'ocupacion'],
    queryFn: () => reportesApi.ocupacion(),
  });

  const { data: horasPico } = useQuery({
    queryKey: ['reportes', 'horas-pico'],
    queryFn: () => reportesApi.horasPico(),
  });

  const { data: stockBajo } = useQuery({
    queryKey: ['reportes', 'stock-bajo'],
    queryFn: () => reportesApi.stockBajo(),
  });

  const { data: rendimiento } = useQuery({
    queryKey: ['reportes', 'rendimiento', estId],
    queryFn: () =>
      reportesApi.rendimientoBarberos({
        establecimiento_id: estId ?? undefined,
      }),
  });

  const horasChart = (horasPico ?? []).map((item) => {
    const row = item as Record<string, unknown>;
    return {
      hora: String(row.hora ?? row.franja ?? ''),
      total: Number(row.cantidad ?? row.total ?? 0),
    };
  });

  return (
    <div className="space-y-6">
      <div className="border-b border-[#D9CFC0] pb-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A67C46]">
          Business Intelligence del Salón
        </p>
        <h1 className="font-display mt-1 text-3xl font-semibold text-[#181411]">
          Reportes &amp; Rentabilidad
        </h1>
      </div>

      {isLoading ? (
        <LoadingLedger label="Generando analítica..." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Horas Pico de Atención</CardTitle>
            </CardHeader>
            <CardContent className="h-72">
              {horasChart.length === 0 ? (
                <p className="text-xs text-[#5E554B]">
                  Sin datos suficientes para graficar horas pico.
                </p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={horasChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#D9CFC0" />
                    <XAxis dataKey="hora" tick={{ fontSize: 11, fill: '#5E554B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#5E554B' }} />
                    <Tooltip />
                    <Bar dataKey="total" fill="#A67C46" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Alertas de Stock Bajo</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-[#ECE5D8]">
              {!stockBajo || stockBajo.length === 0 ? (
                <p className="text-xs text-[#5E554B]">
                  Todo el inventario sobre niveles mínimos.
                </p>
              ) : (
                stockBajo.slice(0, 8).map((item, idx) => {
                  const row = item as Record<string, unknown>;
                  return (
                    <div key={idx} className="flex justify-between py-2.5 text-xs">
                      <span className="font-medium text-[#181411]">
                        {String(row.nombre ?? row.producto ?? 'Producto')}
                      </span>
                      <span className="font-mono-tabular font-semibold text-[#9E3B33]">
                        {String(row.stock_actual ?? 0)} u.
                      </span>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle>Ocupación por Barbero</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="max-h-64 overflow-auto rounded-sm bg-[#F6F2EA] p-3 font-mono-tabular text-[11px] text-[#181411]">
                {JSON.stringify(ocupacion ?? [], null, 2)}
              </pre>
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle>Rendimiento del Equipo</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="max-h-64 overflow-auto rounded-sm bg-[#F6F2EA] p-3 font-mono-tabular text-[11px] text-[#181411]">
                {JSON.stringify(rendimiento ?? [], null, 2)}
              </pre>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
