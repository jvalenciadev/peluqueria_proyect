'use client';

import { useQuery } from '@tanstack/react-query';
import { usePaises } from '@/features/geo/hooks/use-geo';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { LoadingLedger } from '@/shared/ui/data-state';
import { geoApi } from '@/features/geo/api/geo.api';
import * as React from 'react';

export default function SuperAdminGeoPage() {
  const { data: paises, isLoading } = usePaises();
  const [paisId, setPaisId] = React.useState('');

  const { data: deptos } = useQuery({
    queryKey: ['geo', 'deptos', paisId],
    queryFn: () => geoApi.departamentos(paisId),
    enabled: Boolean(paisId),
  });

  return (
    <div className="space-y-6">
      <div className="border-b border-[#D9CFC0] pb-4">
        <h1 className="font-display text-3xl font-semibold text-[#181411]">
          Catálogos Geográficos
        </h1>
      </div>

      {isLoading ? (
        <LoadingLedger label="Cargando países..." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Países Activos</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-[#ECE5D8]">
              {(paises ?? []).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPaisId(p.id)}
                  className="flex w-full cursor-pointer items-center justify-between py-3 text-left text-sm hover:text-[#A67C46]"
                >
                  <span className="font-medium">{p.nombre}</span>
                  <span className="font-mono-tabular text-xs text-[#5E554B]">
                    {p.codigo_iso} · {p.moneda_defecto ?? ''}
                  </span>
                </button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Departamentos / Regiones</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-[#ECE5D8]">
              {!paisId ? (
                <p className="text-xs text-[#5E554B]">
                  Selecciona un país a la izquierda para inspeccionar sus departamentos.
                </p>
              ) : (
                (deptos ?? []).map((d) => (
                  <div key={d.id} className="flex justify-between py-2.5 text-sm">
                    <span>{d.nombre}</span>
                    <span className="font-mono-tabular text-xs text-[#5E554B]">
                      {d.codigo ?? ''}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
