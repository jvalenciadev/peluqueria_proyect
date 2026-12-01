'use client';

import * as React from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AtelierNavbar } from '@/shared/layouts/atelier-navbar';
import { colasApi } from '@/features/colas/api/colas.api';
import { connectAtelierSocket } from '@/core/infrastructure/ws/socket-client';
import { useSessionStore } from '@/core/infrastructure/state/session-store';
import { BarberTicketPass } from '@/shared/ui/ticket-pass';
import { LoadingLedger, ErrorBanner } from '@/shared/ui/data-state';
import { Button } from '@/shared/ui/button';

export default function MiTurnoVivoPage() {
  const params = useParams<{ ticketId: string }>();
  const ticketId = params.ticketId;
  const queryClient = useQueryClient();
  const tokenAcceso = useSessionStore((s) => s.tokenAcceso);

  const { data: ticket, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['colas', 'ticket', ticketId],
    queryFn: () => colasApi.obtenerTicket(ticketId),
    enabled: Boolean(tokenAcceso && ticketId),
    refetchInterval: 10_000,
  });

  const { data: posicion } = useQuery({
    queryKey: ['ticket-posicion', ticketId],
    queryFn: () => colasApi.obtenerPosicion(ticketId),
    enabled: Boolean(tokenAcceso && ticketId),
    refetchInterval: 10_000,
  });

  React.useEffect(() => {
    if (!tokenAcceso || !ticket?.establecimiento_id) return;
    return connectAtelierSocket({
      token: tokenAcceso,
      establecimientoId: ticket.establecimiento_id,
      queryClient,
    });
  }, [tokenAcceso, ticket?.establecimiento_id, queryClient]);

  return (
    <div className="min-h-screen bg-[#F6F2EA]">
      <AtelierNavbar />
      <main className="mx-auto max-w-xl px-4 py-12">
        {isLoading ? (
          <LoadingLedger label="Conectando con tu turno en vivo..." />
        ) : isError || !ticket ? (
          <ErrorBanner error={error} onRetry={() => void refetch()} />
        ) : (
          <div className="space-y-6">
            <div className="text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A67C46]">
                Seguimiento en Tiempo Real
              </p>
              <h1 className="font-display mt-1 text-4xl font-semibold text-[#181411]">
                Tu Pase Digital
              </h1>
            </div>

            <BarberTicketPass
              numeroTicket={ticket.numero_ticket}
              estado={posicion?.estado ?? ticket.estado}
              posicionCola={posicion?.posicion_cola ?? ticket.posicion_cola}
              etaMinutos={posicion?.eta_minutos ?? ticket.eta_minutos}
              barberoNombre={ticket.empleados?.nombre_publico}
              clienteNombre={
                ticket.clientes?.usuarios?.nombre_completo ?? ticket.nombre_invitado
              }
              precioTotal={ticket.precio_total}
              duracionMin={ticket.duracion_total_estimada_min}
              iniciadoEn={posicion?.iniciado_en ?? ticket.iniciado_en}
              pausadoEn={posicion?.pausado_en ?? ticket.pausado_en}
              segundosPausados={
                posicion?.segundos_pausados ?? ticket.segundos_pausados
              }
            />

            <div className="text-center">
              <Link href="/mi-cuenta">
                <Button variant="outline">Volver a Mi Cuenta</Button>
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
