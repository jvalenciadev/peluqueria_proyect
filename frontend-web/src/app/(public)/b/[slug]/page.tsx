'use client';

import * as React from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { MapPin, Phone, Star, Tv, Heart, MessageSquare, Scissors } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEstablecimientoPublico } from '@/features/geo/hooks/use-geo';
import { socialApi } from '@/features/social/api/social.api';
import { useSessionStore } from '@/core/infrastructure/state/session-store';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';
import { LoadingLedger, ErrorBanner } from '@/shared/ui/data-state';

export default function BarberiaPublicaPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const queryClient = useQueryClient();
  const tokenAcceso = useSessionStore((s) => s.tokenAcceso);

  const { data: est, isLoading, isError, error, refetch } = useEstablecimientoPublico(slug);

  const { data: resenas } = useQuery({
    queryKey: ['social', 'calificaciones', est?.id],
    queryFn: () => socialApi.calificaciones(est!.id),
    enabled: Boolean(est?.id),
  });

  const { data: feed } = useQuery({
    queryKey: ['social', 'feed'],
    queryFn: () => socialApi.feed({ limite: 12 }),
  });

  const seguirMutation = useMutation({
    mutationFn: () => socialApi.seguir(est!.id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['geo', 'publico', slug] });
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <LoadingLedger label="Abriendo estudio..." />
      </div>
    );
  }

  if (isError || !est) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <ErrorBanner error={error} onRetry={() => void refetch()} />
      </div>
    );
  }

  const fotos = est.fotos_establecimiento ?? [];
  const publicacionesLocal = (feed ?? []).filter(
    (p) => !p.establecimiento_id || p.establecimiento_id === est.id,
  );
  const heroBg = fotos[0]?.url ?? '/images/hero-atelier.jpg';

  return (
    <div className="bg-[#F7F4EE]">
      {/* Portada Cinematográfica del Estudio */}
      <section className="relative overflow-hidden bg-[#12100E] text-[#F5F0E8]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={heroBg}
          alt={est.nombre}
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#12100E] via-[#12100E]/55 to-[#12100E]/30" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-8 lg:py-24">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge tone="brass">{est.negocios?.nombre ?? 'Casa de Barbería'}</Badge>
                <Badge tone="open">Sillones Abiertos</Badge>
              </div>
              <h1 className="font-display mt-4 text-5xl font-medium tracking-tight sm:text-6xl">
                {est.nombre}
              </h1>
              <div className="mt-4 flex flex-wrap items-center gap-6 text-sm text-[#F5F0E8]/80">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#D3A86A]" />
                  {est.direccion}
                  {est.ciudades?.nombre ? `, ${est.ciudades.nombre}` : ''}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                  <Phone className="h-4 w-4 text-[#D3A86A]" />
                  {est.telefono}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[#D3A86A]">
                  <Star className="h-4 w-4 fill-current" />
                  {Number(est.calificacion_promedio || 5).toFixed(1)} ({est.cantidad_resenas})
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {tokenAcceso ? (
                <Button
                  variant="outline"
                  onClick={() => seguirMutation.mutate()}
                  loading={seguirMutation.isPending}
                >
                  <Heart className="h-4 w-4 text-[#B08752]" />
                  Seguir estudio
                </Button>
              ) : null}
              <Link href={`/pantalla-turnos/${est.id}`}>
                <Button variant="outline">
                  <Tv className="h-4 w-4" />
                  Turnos en Sala
                </Button>
              </Link>
              <Link href={tokenAcceso ? '/dashboard/colas' : '/login'}>
                <Button variant="secondary">
                  <Scissors className="h-4 w-4" />
                  {tokenAcceso ? 'Ir a Cola / Reserva' : 'Tomar Turno'}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-8">
        {fotos.length > 0 ? (
          <div className="mb-14 grid gap-4 sm:grid-cols-3">
            {fotos.slice(0, 3).map((foto) => (
              <div
                key={foto.id}
                className="overflow-hidden rounded-lg border border-[#E4DDD0] bg-[#EFEAE0]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={foto.url}
                  alt={foto.descripcion ?? est.nombre}
                  className="h-60 w-full object-cover"
                />
              </div>
            ))}
          </div>
        ) : null}

        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-6 flex items-baseline justify-between border-b border-[#E4DDD0] pb-3">
              <h2 className="font-display text-3xl font-medium text-[#161412]">
                Lookbook del Estudio
              </h2>
              <span className="text-xs text-[#686056]">
                {publicacionesLocal.length} publicaciones
              </span>
            </div>

            {publicacionesLocal.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#DDD5C7] bg-[#FFFFFF] p-8 text-sm text-[#686056]">
                Aún no hay trabajos publicados en esta sucursal.
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                {publicacionesLocal.slice(0, 6).map((pub) => (
                  <figure
                    key={pub.id}
                    className="overflow-hidden rounded-lg border border-[#E4DDD0] bg-[#FFFFFF]"
                  >
                    {pub.tipo_media === 'IMAGEN' ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={pub.url_media}
                        alt={pub.descripcion ?? 'Corte'}
                        className="h-64 w-full object-cover"
                      />
                    ) : pub.url_media.endsWith('.m3u8') ? (
                      <div className="relative h-64 w-full overflow-hidden bg-[#12100E]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/images/barber-fade.jpg"
                          alt={pub.descripcion ?? 'Reel de estudio'}
                          className="h-full w-full object-cover opacity-80"
                        />
                        <span className="absolute left-3 top-3 rounded-full bg-[#12100E]/80 px-2.5 py-1 text-[10px] uppercase tracking-wider text-[#D3A86A]">
                          Video Reel
                        </span>
                      </div>
                    ) : (
                      <video
                        src={pub.url_media}
                        controls
                        className="h-64 w-full bg-[#12100E] object-cover"
                      />
                    )}
                    <figcaption className="px-4 py-3 text-xs text-[#686056]">
                      {pub.descripcion ?? 'Trabajo de estudio'}
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-lg border border-[#E4DDD0] bg-[#FFFFFF] p-6">
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#B08752]">
                Opiniones Verificadas
              </p>
              <h2 className="font-display mt-1 text-3xl font-medium text-[#161412]">
                Reseñas de Clientes
              </h2>

              <div className="mt-5 divide-y divide-[#EFEAE0]">
                {!resenas || resenas.length === 0 ? (
                  <p className="py-4 text-sm text-[#686056]">
                    Aún no hay reseñas publicadas para esta sucursal.
                  </p>
                ) : (
                  resenas.slice(0, 6).map((r) => (
                    <div key={r.id} className="py-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#161412]">
                          {r.clientes?.usuarios?.nombre_completo ?? 'Cliente'}
                        </span>
                        <span className="font-mono-tabular font-semibold text-[#B08752]">
                          ★ {r.puntuacion}/5
                        </span>
                      </div>
                      {r.comentario ? (
                        <p className="mt-1.5 flex items-start gap-1.5 text-xs text-[#686056]">
                          <MessageSquare className="mt-0.5 h-3 w-3 shrink-0" />
                          {r.comentario}
                        </p>
                      ) : null}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
