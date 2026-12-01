'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowRight, Scissors, CreditCard, Calendar, Clock } from 'lucide-react';
import { reportesApi } from '@/features/reportes/api/reportes.api';
import { useSessionStore } from '@/core/infrastructure/state/session-store';
import { colasApi } from '@/features/colas/api/colas.api';
import { ventasCajaApi, isTurnoCajaAbierto } from '@/features/ventas-caja/api/ventas-caja.api';
import { empleadosApi } from '@/features/empleados/api/empleados.api';
import { formatBob } from '@/core/domain/money';
import { ESTADO_TICKET_LABELS } from '@/core/domain/queue';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { LoadingLedger } from '@/shared/ui/data-state';

export default function DashboardOverviewPage() {
  const estId = useSessionStore((s) => s.activeEstablecimientoId);

  const { data: dashboard, isLoading } = useQuery({
    queryKey: ['reportes', 'dashboard'],
    queryFn: () => reportesApi.dashboard(),
  });

  const { data: cola } = useQuery({
    queryKey: ['colas', estId],
    queryFn: () => colasApi.listarColaEstablecimiento(estId!),
    enabled: Boolean(estId),
  });

  const { data: caja } = useQuery({
    queryKey: ['caja', 'actual', estId],
    queryFn: () => ventasCajaApi.turnoActual(estId!),
    enabled: Boolean(estId),
  });

  const { data: empleados } = useQuery({
    queryKey: ['empleados'],
    queryFn: () => empleadosApi.listar(),
  });

  if (isLoading) {
    return <LoadingLedger label="Calculando pulso operativo del día..." />;
  }

  const activos = (empleados ?? []).filter((e) => e.disponible_para_cola).length;

  return (
    <div className="space-y-8">
      {/* Banner operativo del día */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E4DDD0] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#B08752]">
            Pulso del Estudio
          </p>
          <h1 className="font-display mt-1 text-4xl font-medium text-[#161412]">
            Resumen de Jornada
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/colas">
            <Button variant="primary" size="sm">
              <Scissors className="h-3.5 w-3.5" />
              Ir a Sillones
            </Button>
          </Link>
          <Link href="/dashboard/caja">
            <Button variant="secondary" size="sm">
              <CreditCard className="h-3.5 w-3.5" />
              Abrir POS
            </Button>
          </Link>
        </div>
      </div>

      {/* Métricas en barra unificada */}
      <div className="grid divide-y divide-[#E4DDD0] overflow-hidden rounded-lg border border-[#E4DDD0] bg-[#FFFFFF] sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
        <div className="p-6">
          <p className="text-xs text-[#686056]">Ingresos de hoy</p>
          <p className="font-mono-tabular mt-2 text-3xl font-semibold text-[#161412]">
            {formatBob((dashboard?.ventas_hoy_total as number | string | undefined) ?? 0)}
          </p>
          <p className="mt-1 text-xs text-[#686056]">
            {String(dashboard?.ventas_hoy_cantidad ?? 0)} órdenes emitidas
          </p>
        </div>

        <div className="p-6">
          <p className="text-xs text-[#686056]">Clientes en cola</p>
          <p className="font-mono-tabular mt-2 text-3xl font-semibold text-[#161412]">
            {cola?.length ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#686056]">
            {activos} barberos recibiendo turnos
          </p>
        </div>

        <div className="p-6">
          <p className="text-xs text-[#686056]">Citas agendadas</p>
          <p className="font-mono-tabular mt-2 text-3xl font-semibold text-[#161412]">
            {String(dashboard?.citas_hoy ?? 0)}
          </p>
          <Link
            href="/dashboard/citas"
            className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#B08752] hover:underline"
          >
            Ver agenda <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="p-6">
          <p className="text-xs text-[#686056]">Turno de caja</p>
          <div className="mt-2.5">
            <Badge tone={isTurnoCajaAbierto(caja) ? 'open' : 'neutral'}>
              {isTurnoCajaAbierto(caja) ? 'Abierta' : 'Cerrada'}
            </Badge>
          </div>
          <p className="font-mono-tabular mt-2 text-xs text-[#686056]">
            {caja?.monto_apertura ? `Base: ${formatBob(caja.monto_apertura)}` : 'Sin apertura hoy'}
          </p>
        </div>
      </div>

      {/* Dos columnas asimétricas: Cola en vivo + Accesos directos */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-[#E4DDD0] bg-[#FFFFFF] p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-3">
            <h2 className="font-display text-2xl font-medium text-[#161412]">
              Actividad de Cola en Vivo
            </h2>
            <Link
              href="/dashboard/colas"
              className="text-xs font-medium text-[#B08752] hover:underline"
            >
              Gestionar sillones →
            </Link>
          </div>

          {!cola || cola.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#686056]">
              No hay clientes esperando en este momento.
            </div>
          ) : (
            <div className="divide-y divide-[#EFEAE0]">
              {cola.slice(0, 6).map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-4 py-3 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono-tabular text-sm font-semibold text-[#161412]">
                      {t.numero_ticket}
                    </span>
                    <div>
                      <p className="font-medium text-[#161412]">
                        {t.clientes?.usuarios?.nombre_completo ??
                          t.nombre_invitado ??
                          'Cliente'}
                      </p>
                      <p className="text-[#686056]">
                        {t.empleados?.nombre_publico ?? 'Barbero'}
                      </p>
                    </div>
                  </div>
                  <Badge tone={t.estado === 'LLAMADO' ? 'called' : 'open'}>
                    {ESTADO_TICKET_LABELS[t.estado]}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4 lg:col-span-5">
          <div className="overflow-hidden rounded-lg border border-[#E4DDD0] bg-[#151210] text-[#F5F0E8]">
            <div className="p-6">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#D3A86A]">
                Atajos Rápidos
              </p>
              <h3 className="font-display mt-1 text-2xl font-medium">
                Operación de Piso
              </h3>
              <div className="mt-5 grid gap-2.5">
                <Link
                  href="/dashboard/citas"
                  className="flex items-center justify-between rounded-md border border-[#F5F0E8]/10 bg-[#F5F0E8]/5 px-4 py-3 text-xs transition-colors hover:bg-[#F5F0E8]/12"
                >
                  <span className="flex items-center gap-2.5">
                    <Calendar className="h-4 w-4 text-[#D3A86A]" />
                    Check-in de citas programadas
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#D3A86A]" />
                </Link>
                <Link
                  href="/dashboard/inventario"
                  className="flex items-center justify-between rounded-md border border-[#F5F0E8]/10 bg-[#F5F0E8]/5 px-4 py-3 text-xs transition-colors hover:bg-[#F5F0E8]/12"
                >
                  <span className="flex items-center gap-2.5">
                    <Clock className="h-4 w-4 text-[#D3A86A]" />
                    Registrar compra o ajuste de stock
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#D3A86A]" />
                </Link>
                <Link
                  href="/dashboard/social"
                  className="flex items-center justify-between rounded-md border border-[#F5F0E8]/10 bg-[#F5F0E8]/5 px-4 py-3 text-xs transition-colors hover:bg-[#F5F0E8]/12"
                >
                  <span className="flex items-center gap-2.5">
                    <Scissors className="h-4 w-4 text-[#D3A86A]" />
                    Publicar trabajo en Lookbook
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#D3A86A]" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
