'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { MapPin, Search, Star } from 'lucide-react';
import { useEstablecimientosBuscar } from '@/features/geo/hooks/use-geo';
import type { EstablecimientoCercano } from '@/features/geo/api/geo.api';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { LoadingLedger, ErrorBanner, EmptyState } from '@/shared/ui/data-state';

const BarberMap = dynamic(
  () => import('@/features/geo/components/barber-map').then((m) => m.BarberMap),
  { ssr: false, loading: () => <LoadingLedger label="Iniciando mapa cartográfico..." /> },
);

export default function ExplorarPage() {
  const [q, setQ] = React.useState('');
  const [useGeo, setUseGeo] = React.useState(false);
  const [coords, setCoords] = React.useState({ lat: -12.1211, lng: -77.0297 });
  const [radioKm, setRadioKm] = React.useState(15);
  const [selected, setSelected] = React.useState<EstablecimientoCercano | null>(null);

  const { data: items, isLoading, isError, error, refetch } = useEstablecimientosBuscar({
    q: q.trim() || undefined,
    lat: useGeo ? coords.lat : undefined,
    lng: useGeo ? coords.lng : undefined,
    radio_km: useGeo ? radioKm : undefined,
    limit: 30,
  });

  const activarGps = () => {
    setUseGeo(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => undefined,
      );
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[#D9CFC0] pb-5 md:flex-row md:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A67C46]">
            Exploración Geoespacial PostGIS
          </p>
          <h1 className="font-display mt-1 text-4xl font-semibold text-[#181411]">
            Encuentra tu Barbería
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5E554B]" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Nombre o dirección..."
              className="pl-9"
            />
          </div>
          <Button
            type="button"
            variant={useGeo ? 'secondary' : 'outline'}
            onClick={activarGps}
          >
            <MapPin className="h-4 w-4" />
            {useGeo ? `Radio ${radioKm} km` : 'Filtrar por radio GPS'}
          </Button>
          {useGeo ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setRadioKm((r) => (r === 15 ? 30 : 15))}
            >
              Ampliar radio
            </Button>
          ) : null}
        </div>
      </div>

      {isError ? <ErrorBanner error={error} onRetry={() => void refetch()} /> : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          {isLoading ? (
            <LoadingLedger label="Buscando sucursales..." />
          ) : !items || items.length === 0 ? (
            <EmptyState
              title="Sin resultados cercanos"
              description="Intenta ampliar el radio de búsqueda o quitar el filtro de texto."
            />
          ) : (
            items.map((local) => (
              <div
                key={local.id}
                onClick={() => setSelected(local)}
                className={`cursor-pointer rounded-sm border p-4 transition-colors ${
                  selected?.id === local.id
                    ? 'border-[#A67C46] bg-[#FFFDF9]'
                    : 'border-[#D9CFC0] bg-[#FFFDF9]/80 hover:border-[#A67C46]/70'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-[#5E554B]">
                      {local.ciudad_nombre}
                    </p>
                    <h3 className="font-display text-xl font-semibold text-[#181411]">
                      {local.nombre}
                    </h3>
                  </div>
                  <span className="font-mono-tabular inline-flex items-center gap-1 text-xs font-semibold">
                    <Star className="h-3.5 w-3.5 fill-[#A67C46] text-[#A67C46]" />
                    {Number(local.calificacion_promedio || 5).toFixed(1)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#5E554B]">{local.direccion}</p>
                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="font-mono-tabular text-[#5E554B]">
                    {local.distancia_metros !== null
                      ? `A ${(local.distancia_metros / 1000).toFixed(2)} km`
                      : local.telefono}
                  </span>
                  <div className="flex items-center gap-3">
                    <Link
                      href={`/pantalla-turnos/${local.id}`}
                      className="text-[#5E554B] hover:text-[#181411]"
                    >
                      Ver pantalla
                    </Link>
                    <Link
                      href={`/b/${local.slug}`}
                      className="font-semibold text-[#A67C46] hover:underline"
                    >
                      Entrar →
                    </Link>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="lg:col-span-7">
          <div className="sticky top-20">
            <BarberMap
              items={items ?? []}
              centerLat={coords.lat}
              centerLng={coords.lng}
              onSelect={setSelected}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
