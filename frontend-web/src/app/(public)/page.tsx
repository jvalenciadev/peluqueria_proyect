'use client';

import * as React from 'react';
import Link from 'next/link';
import { MapPin, Search, Star, ArrowRight, Tv, ArrowUpRight } from 'lucide-react';
import { useEstablecimientosBuscar } from '@/features/geo/hooks/use-geo';
import { Button } from '@/shared/ui/button';
import { LoadingLedger, ErrorBanner, EmptyState } from '@/shared/ui/data-state';

const SALON_IMAGES = [
  '/images/barber-fade.jpg',
  '/images/salon-lounge.jpg',
  '/images/craft-ritual.jpg',
  '/images/hero-atelier.jpg',
  '/images/apothecary-shelf.jpg',
];

export default function HomePage() {
  const [query, setQuery] = React.useState('');
  const [selectedCity, setSelectedCity] = React.useState('TODAS');
  const [coords, setCoords] = React.useState<{ lat?: number; lng?: number }>({});

  const { data: locales, isLoading, isError, error, refetch } = useEstablecimientosBuscar({
    q: query.trim() || undefined,
    lat: coords.lat,
    lng: coords.lng,
    radio_km: coords.lat ? 20 : undefined,
    limit: 20,
  });

  const ciudades = React.useMemo(() => {
    const set = new Set<string>();
    (locales ?? []).forEach((l) => {
      if (l.ciudad_nombre) set.add(l.ciudad_nombre);
    });
    return ['TODAS', ...Array.from(set)];
  }, [locales]);

  const localesFiltrados = React.useMemo(() => {
    if (!locales) return [];
    if (selectedCity === 'TODAS') return locales;
    return locales.filter((l) => l.ciudad_nombre === selectedCity);
  }, [locales, selectedCity]);

  const handleUseLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setCoords({ lat: -12.1211, lng: -77.0297 }),
    );
  };

  return (
    <div className="bg-[#F7F4EE]">
      {/* 1. Hero Cinematográfico Full-Screen */}
      <section className="relative min-h-[82vh] w-full overflow-hidden bg-[#12100E] text-[#F5F0E8]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero-atelier.jpg"
          alt="Interior de barbería contemporánea"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16,14,12,0.5) 0%, rgba(16,14,12,0.28) 45%, rgba(16,14,12,0.92) 100%)',
          }}
        />

        <div className="relative mx-auto flex min-h-[82vh] max-w-7xl flex-col justify-between px-4 py-12 sm:px-8 lg:py-16">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.26em] text-[#D3A86A]">
            <span>Maison Barbe · Oficio &amp; Grooming</span>
            <span className="hidden font-mono-tabular sm:inline">
              Sillones en tiempo real
            </span>
          </div>

          <div className="my-auto grid gap-10 py-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <h1 className="font-display text-5xl font-medium leading-[0.98] tracking-tight text-[#F5F0E8] sm:text-7xl lg:text-8xl">
                El ritual del corte,
                <span className="block italic text-[#D3A86A]">
                  sin esperas innecesarias.
                </span>
              </h1>
            </div>
            <div className="lg:col-span-4 space-y-5">
              <p className="text-sm leading-relaxed text-[#F5F0E8]/80">
                Descubre casas de barbería y salones de estética seleccionados cerca de ti, consulta el tiempo real de cada sillón y aparta tu turno antes de salir.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/explorar">
                  <Button variant="secondary" size="md">
                    Explorar Mapa
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/mi-cuenta">
                  <Button
                    variant="outline"
                    size="md"
                    className="border-[#F5F0E8]/25 bg-transparent text-[#F5F0E8] hover:bg-[#F5F0E8]/10"
                  >
                    Tarjeta 15 Cortes
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* Buscador Flotante */}
          <div className="flex flex-col gap-2 rounded-lg border border-[#F5F0E8]/15 bg-[#161412]/85 p-2.5 backdrop-blur-md sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D3A86A]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nombre de barbería, zona o dirección..."
                className="h-11 w-full bg-transparent pl-10 pr-3 text-sm text-[#F5F0E8] placeholder:text-[#F5F0E8]/50 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleUseLocation}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-[#F5F0E8]/20 px-4 text-xs font-medium text-[#F5F0E8] transition-colors hover:bg-[#F5F0E8]/10"
              >
                <MapPin className="h-3.5 w-3.5 text-[#D3A86A]" />
                {coords.lat ? 'GPS Activo' : 'Usar ubicación'}
              </button>
              <Link href="/explorar">
                <Button variant="secondary" size="md">
                  Buscar
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Galería Fotográfica de Barberías (Lookbook Editorial Asimétrico) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-8 lg:py-24">
        <div className="mb-10 flex flex-col justify-between gap-4 border-b border-[#E4DDD0] pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#B08752]">
              Colección de Casas
            </p>
            <h2 className="font-display mt-2 text-4xl font-medium text-[#161412] sm:text-5xl">
              Barberías &amp; Salones Abiertos
            </h2>
          </div>
          <Link
            href="/explorar"
            className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#161412] hover:text-[#B08752]"
          >
            Ver mapa interactivo
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {ciudades.length > 1 ? (
          <div className="mb-8 flex flex-wrap gap-2">
            {ciudades.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => setSelectedCity(city)}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  selectedCity === city
                    ? 'bg-[#161412] text-[#F5F0E8]'
                    : 'border border-[#E4DDD0] bg-[#FFFFFF] text-[#686056] hover:border-[#B08752] hover:text-[#161412]'
                }`}
              >
                {city === 'TODAS' ? `Todas las casas (${locales?.length ?? 0})` : city}
              </button>
            ))}
          </div>
        ) : null}

        {isLoading ? (
          <LoadingLedger label="Cargando casas disponibles..." />
        ) : isError ? (
          <ErrorBanner error={error} onRetry={() => void refetch()} />
        ) : localesFiltrados.length === 0 ? (
          <EmptyState
            title="Sin resultados para ese filtro"
            description="Prueba con otro nombre o limpia la búsqueda."
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-12">
            {localesFiltrados.map((local, idx) => {
              const img = SALON_IMAGES[idx % SALON_IMAGES.length]!;
              const isHeroTile = idx === 0 || idx === 3;
              return (
                <article
                  key={local.id}
                  className={`group flex flex-col overflow-hidden rounded-lg border border-[#E4DDD0] bg-[#FFFFFF] transition-all hover:border-[#B08752] ${
                    isHeroTile ? 'lg:col-span-7' : 'lg:col-span-5'
                  }`}
                >
                  <Link href={`/b/${local.slug}`} className="relative h-64 w-full overflow-hidden bg-[#151210] sm:h-72">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img}
                      alt={local.nombre}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#12100E]/75 via-transparent to-transparent" />
                    <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-[#12100E]/75 px-3 py-1 text-[11px] font-medium text-[#F5F0E8] backdrop-blur-sm">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]" />
                      {local.ciudad_nombre}
                    </div>
                    <div className="absolute bottom-4 right-4 flex items-center gap-1 rounded-full bg-[#FFFFFF]/90 px-2.5 py-1 font-mono-tabular text-xs font-semibold text-[#161412]">
                      <Star className="h-3 w-3 fill-[#B08752] text-[#B08752]" />
                      {Number(local.calificacion_promedio || 5).toFixed(1)}
                    </div>
                  </Link>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <h3 className="font-display text-2xl font-medium text-[#161412] group-hover:text-[#96703F]">
                        <Link href={`/b/${local.slug}`}>{local.nombre}</Link>
                      </h3>
                      <p className="mt-1 text-xs text-[#686056]">
                        {local.direccion}
                        {local.distancia_metros !== null
                          ? ` · ${(local.distancia_metros / 1000).toFixed(1)} km`
                          : ''}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[#EFEAE0] pt-4">
                      <Link
                        href={`/pantalla-turnos/${local.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#686056] hover:text-[#161412]"
                      >
                        <Tv className="h-3.5 w-3.5 text-[#B08752]" />
                        Ver sala en vivo
                      </Link>
                      <Link
                        href={`/b/${local.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#161412] hover:text-[#B08752]"
                      >
                        Entrar al estudio
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Franja Oscura Contrastada: Los 3 Rituales del Estudio */}
      <section className="bg-[#151210] py-16 text-[#F5F0E8] lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="mb-12 max-w-2xl">
            <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#D3A86A]">
              Arquitectura del Servicio
            </p>
            <h2 className="font-display mt-2 text-4xl font-medium sm:text-5xl">
              Pensado para quien corta y para quien espera.
            </h2>
          </div>

          <div className="grid gap-8 lg:grid-cols-3">
            {[
              {
                img: '/images/barber-fade.jpg',
                tag: 'Tiempo Real',
                title: 'Cola Virtual por Sillón',
                desc: 'Cada barbero gestiona su estación con cálculo dinámico de ETA y notificaciones en vivo vía WebSocket.',
              },
              {
                img: '/images/salon-lounge.jpg',
                tag: 'Agenda Inteligente',
                title: 'Reservas sin Solapamientos',
                desc: 'Horarios partidos, pausas, ausencias y check-in directo a la sala cuando el cliente llega al local.',
              },
              {
                img: '/images/apothecary-shelf.jpg',
                tag: 'Boticario & Fidelidad',
                title: '15 Cortes, 1 Cortesía',
                desc: 'Venta de productos en caja POS y tarjeta digital global que premia cada visita completada.',
              },
            ].map((item) => (
              <div key={item.title} className="group space-y-4">
                <div className="overflow-hidden rounded-lg bg-[#211D19]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.img}
                    alt={item.title}
                    className="h-64 w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#D3A86A]">
                  {item.tag}
                </p>
                <h3 className="font-display text-2xl font-medium">{item.title}</h3>
                <p className="text-xs leading-relaxed text-[#F5F0E8]/70">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
