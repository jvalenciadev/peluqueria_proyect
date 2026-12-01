'use client';

import * as React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Play,
  Pause,
  CheckCircle2,
  BellRing,
  XCircle,
  Plus,
  ArrowRightLeft,
  UserX,
  Scissors,
  Power,
} from 'lucide-react';
import { useSessionStore } from '@/core/infrastructure/state/session-store';
import { colasApi, type TicketColaItem } from '@/features/colas/api/colas.api';
import { empleadosApi } from '@/features/empleados/api/empleados.api';
import { serviciosApi } from '@/features/servicios/api/servicios.api';
import {
  calculateAttendanceElapsedSeconds,
  canExecuteTicketAction,
  ESTADO_TICKET_LABELS,
  formatEtaMinutes,
  formatStopwatchSeconds,
  type TicketAction,
} from '@/core/domain/queue';
import { formatBob } from '@/core/domain/money';
import { extractErrorMessage } from '@/core/infrastructure/http/api-envelope';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';
import { Input, Select, FieldLabel } from '@/shared/ui/input';
import { Dialog, DialogContent, DialogTrigger } from '@/shared/ui/dialog';
import { LoadingLedger, ErrorBanner, EmptyState } from '@/shared/ui/data-state';

function LiveStopwatch({ ticket }: { ticket: TicketColaItem }) {
  const { estado, iniciado_en, pausado_en, segundos_pausados } = ticket;
  const [elapsed, setElapsed] = React.useState(() =>
    formatStopwatchSeconds(
      calculateAttendanceElapsedSeconds({
        estado,
        iniciado_en,
        pausado_en,
        segundos_pausados,
      }),
    ),
  );

  React.useEffect(() => {
    const sync = () => {
      setElapsed(
        formatStopwatchSeconds(
          calculateAttendanceElapsedSeconds({
            estado,
            iniciado_en,
            pausado_en,
            segundos_pausados,
          }),
        ),
      );
    };
    sync();
    if (estado !== 'EN_ATENCION') {
      return undefined;
    }
    const timer = setInterval(sync, 1000);
    return () => clearInterval(timer);
  }, [estado, iniciado_en, pausado_en, segundos_pausados]);

  const prefix =
    ticket.estado === 'PAUSADO'
      ? 'Pausado · '
      : ticket.estado === 'LLAMADO'
        ? 'Por sentar · '
        : 'Corte · ';

  return (
    <span
      className={`font-mono-tabular text-xs font-medium ${
        ticket.estado === 'EN_ATENCION'
          ? 'text-[#294D3E]'
          : ticket.estado === 'PAUSADO'
            ? 'text-[#9B6B2F]'
            : 'text-[#686056]'
      }`}
    >
      {prefix}
      {elapsed}
    </span>
  );
}

export default function ColasDashboardPage() {
  const queryClient = useQueryClient();
  const estId = useSessionStore((s) => s.activeEstablecimientoId);

  const [openNew, setOpenNew] = React.useState(false);
  const [nombreInvitado, setNombreInvitado] = React.useState('');
  const [telefonoInvitado, setTelefonoInvitado] = React.useState('');
  const [selectedEmpId, setSelectedEmpId] = React.useState('');
  const [selectedSrvId, setSelectedSrvId] = React.useState('');
  const [actionError, setActionError] = React.useState<string | null>(null);

  const [transferTicket, setTransferTicket] = React.useState<TicketColaItem | null>(null);
  const [transferEmpId, setTransferEmpId] = React.useState('');

  const { data: cola, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['colas', estId],
    queryFn: () => colasApi.listarColaEstablecimiento(estId!),
    enabled: Boolean(estId),
  });

  const { data: empleados } = useQuery({
    queryKey: ['empleados'],
    queryFn: () => empleadosApi.listar(),
  });

  const { data: servicios } = useQuery({
    queryKey: ['servicios'],
    queryFn: () => serviciosApi.listarServicios(),
  });

  const crearMutation = useMutation({
    mutationFn: () =>
      colasApi.crearTicket({
        establecimiento_id: estId!,
        empleado_id: selectedEmpId,
        servicio_ids: [selectedSrvId],
        nombre_invitado: nombreInvitado.trim() || undefined,
        telefono_invitado: telefonoInvitado.trim() || undefined,
      }),
    onSuccess: () => {
      setOpenNew(false);
      setNombreInvitado('');
      setTelefonoInvitado('');
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['colas', estId] });
    },
    onError: (err) => setActionError(extractErrorMessage(err)),
  });

  const actionMutation = useMutation({
    mutationFn: ({
      ticketId,
      action,
      body,
    }: {
      ticketId: string;
      action: TicketAction;
      body?: Record<string, unknown>;
    }) => colasApi.ejecutarAccion(ticketId, action, body),
    onSuccess: () => {
      setActionError(null);
      setTransferTicket(null);
      void queryClient.invalidateQueries({ queryKey: ['colas', estId] });
    },
    onError: (err) => setActionError(extractErrorMessage(err)),
  });

  const toggleColaMutation = useMutation({
    mutationFn: ({ id, next }: { id: string; next: boolean }) =>
      empleadosApi.cambiarDisponibilidadCola(id, next),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['empleados'] });
    },
  });

  const addServiceMutation = useMutation({
    mutationFn: ({ ticketId, servicioId }: { ticketId: string; servicioId: string }) =>
      colasApi.agregarServicio(ticketId, servicioId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['colas', estId] });
    },
    onError: (err) => setActionError(extractErrorMessage(err)),
  });

  if (!estId) {
    return (
      <EmptyState
        title="Selecciona una sucursal"
        description="Elige una sucursal en la barra superior para operar sus sillones."
      />
    );
  }

  const tickets = cola ?? [];
  const barbers = empleados ?? [];

  const renderTicketActions = (t: TicketColaItem) => (
    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#EFEAE0] pt-2.5">
      {canExecuteTicketAction(t.estado, 'llamar') ? (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => actionMutation.mutate({ ticketId: t.id, action: 'llamar' })}
        >
          <BellRing className="h-3 w-3" />
          Llamar
        </Button>
      ) : null}
      {canExecuteTicketAction(t.estado, 'iniciar') ? (
        <Button
          size="sm"
          variant="forest"
          onClick={() => actionMutation.mutate({ ticketId: t.id, action: 'iniciar' })}
        >
          <Play className="h-3 w-3" />
          Sentar
        </Button>
      ) : null}
      {canExecuteTicketAction(t.estado, 'pausar') ? (
        <Button
          size="sm"
          variant="outline"
          onClick={() => actionMutation.mutate({ ticketId: t.id, action: 'pausar' })}
        >
          <Pause className="h-3 w-3" />
        </Button>
      ) : null}
      {canExecuteTicketAction(t.estado, 'reanudar') ? (
        <Button
          size="sm"
          variant="forest"
          onClick={() => actionMutation.mutate({ ticketId: t.id, action: 'reanudar' })}
        >
          <Play className="h-3 w-3" />
        </Button>
      ) : null}
      {canExecuteTicketAction(t.estado, 'completar') ? (
        <Button
          size="sm"
          variant="primary"
          onClick={() => actionMutation.mutate({ ticketId: t.id, action: 'completar' })}
        >
          <CheckCircle2 className="h-3 w-3" />
          Terminar
        </Button>
      ) : null}
      {canExecuteTicketAction(t.estado, 'no-asistio') ? (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => actionMutation.mutate({ ticketId: t.id, action: 'no-asistio' })}
        >
          <UserX className="h-3 w-3" />
        </Button>
      ) : null}
      {canExecuteTicketAction(t.estado, 'transferir') ? (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setTransferTicket(t);
            setTransferEmpId('');
          }}
        >
          <ArrowRightLeft className="h-3 w-3" />
        </Button>
      ) : null}
      {t.estado === 'EN_ATENCION' && servicios && servicios[0] ? (
        <Button
          size="sm"
          variant="ghost"
          onClick={() =>
            addServiceMutation.mutate({
              ticketId: t.id,
              servicioId: servicios[0]!.id,
            })
          }
        >
          <Plus className="h-3 w-3" />
          Extra
        </Button>
      ) : null}
      {canExecuteTicketAction(t.estado, 'cancelar') ? (
        <Button
          size="sm"
          variant="ghost"
          className="text-[#9B362E]"
          onClick={() =>
            actionMutation.mutate({
              ticketId: t.id,
              action: 'cancelar',
              body: { motivo: 'Cancelado desde consola' },
            })
          }
        >
          <XCircle className="h-3 w-3" />
        </Button>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E4DDD0] pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#B08752]">
            Despacho en Tiempo Real
          </p>
          <h1 className="font-display mt-1 text-3xl font-medium text-[#161412]">
            Sillones &amp; Cola Activa
          </h1>
        </div>

        <Dialog open={openNew} onOpenChange={setOpenNew}>
          <DialogTrigger asChild>
            <Button variant="primary">
              <Plus className="h-4 w-4" />
              Nuevo Turno Walk-in
            </Button>
          </DialogTrigger>
          <DialogContent
            title="Emitir Ticket de Cola"
            description="Protegido con Idempotency-Key para evitar duplicados."
          >
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!selectedSrvId || !selectedEmpId) return;
                crearMutation.mutate();
              }}
            >
              <div>
                <FieldLabel>Servicio principal</FieldLabel>
                <Select
                  required
                  value={selectedSrvId}
                  onChange={(e) => setSelectedSrvId(e.target.value)}
                >
                  <option value="">Selecciona un servicio...</option>
                  {(servicios ?? []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre} ({s.duracion_base_min} min)
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <FieldLabel>Barbero / Sillón</FieldLabel>
                <Select
                  required
                  value={selectedEmpId}
                  onChange={(e) => setSelectedEmpId(e.target.value)}
                >
                  <option value="">Selecciona un barbero...</option>
                  {barbers.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.nombre_publico}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel>Nombre invitado</FieldLabel>
                  <Input
                    value={nombreInvitado}
                    onChange={(e) => setNombreInvitado(e.target.value)}
                    placeholder="Carlos Prueba"
                  />
                </div>
                <div>
                  <FieldLabel>Teléfono</FieldLabel>
                  <Input
                    value={telefonoInvitado}
                    onChange={(e) => setTelefonoInvitado(e.target.value)}
                    placeholder="+59170000001"
                  />
                </div>
              </div>
              <Button
                type="submit"
                className="w-full"
                loading={crearMutation.isPending}
              >
                Emitir Ticket
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {actionError ? <ErrorBanner error={new Error(actionError)} /> : null}
      {isError ? <ErrorBanner error={error} onRetry={() => void refetch()} /> : null}

      {isLoading ? (
        <LoadingLedger label="Sincronizando sillones de la sucursal..." />
      ) : barbers.length === 0 ? (
        <EmptyState
          title="Sin sillones configurados"
          description="Registra barberos en Equipo para operar las estaciones de atención."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {barbers.map((barber) => {
            const barberTickets = tickets.filter(
              (t) => t.empleado_id === barber.id || t.empleados?.id === barber.id,
            );
            const inChair =
              barberTickets.find(
                (t) => t.estado === 'EN_ATENCION' || t.estado === 'PAUSADO',
              ) ?? barberTickets.find((t) => t.estado === 'LLAMADO');
            const waiting = barberTickets.filter(
              (t) =>
                t.id !== inChair?.id &&
                (t.estado === 'ESPERANDO' || t.estado === 'LLAMADO'),
            );

            return (
              <section
                key={barber.id}
                className="flex flex-col overflow-hidden rounded-lg border border-[#E4DDD0] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(22,20,18,0.03)]"
              >
                <header className="flex items-center justify-between border-b border-[#EFEAE0] px-5 py-4">
                  <div>
                    <h2 className="font-display text-xl font-medium text-[#161412]">
                      {barber.nombre_publico}
                    </h2>
                    <p className="text-[11px] text-[#686056]">
                      {barber.especialidad ?? 'Barbería & Estilo'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      toggleColaMutation.mutate({
                        id: barber.id,
                        next: !barber.disponible_para_cola,
                      })
                    }
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                      barber.disponible_para_cola
                        ? 'bg-[#294D3E]/12 text-[#294D3E]'
                        : 'bg-[#EFEAE0] text-[#686056]'
                    }`}
                  >
                    <Power className="h-3 w-3" />
                    {barber.disponible_para_cola ? 'Disponible' : 'En Break'}
                  </button>
                </header>

                <div className="border-b border-[#EFEAE0] bg-[#F7F4EE]/60 p-4">
                  <div className="mb-2 flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-[#686056]">
                    <span>En Sillón</span>
                    {inChair ? <LiveStopwatch ticket={inChair} /> : null}
                  </div>

                  {inChair ? (
                    <div className="rounded-md border border-[#B08752]/40 bg-[#FFFFFF] p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono-tabular text-2xl font-semibold text-[#161412]">
                            {inChair.numero_ticket}
                          </span>
                          <p className="text-sm font-medium text-[#161412]">
                            {inChair.clientes?.usuarios?.nombre_completo ??
                              inChair.nombre_invitado ??
                              'Cliente'}
                          </p>
                        </div>
                        <Badge
                          tone={
                            inChair.estado === 'LLAMADO'
                              ? 'called'
                              : inChair.estado === 'PAUSADO'
                                ? 'neutral'
                                : 'open'
                          }
                        >
                          {ESTADO_TICKET_LABELS[inChair.estado]}
                        </Badge>
                      </div>
                      {renderTicketActions(inChair)}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 rounded-md border border-dashed border-[#DDD5C7] bg-[#FFFFFF]/60 p-3.5 text-xs text-[#686056]">
                      <Scissors className="h-4 w-4 text-[#B08752]" />
                      <span>Sillón libre esperando turno</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 divide-y divide-[#EFEAE0] p-4">
                  <p className="pb-2 text-[11px] font-medium uppercase tracking-wider text-[#686056]">
                    En espera ({waiting.length})
                  </p>
                  {waiting.length === 0 ? (
                    <p className="py-4 text-xs text-[#686056]">
                      Sin fila asignada a este sillón.
                    </p>
                  ) : (
                    waiting.map((t) => (
                      <div key={t.id} className="py-3">
                        <div className="flex items-baseline justify-between gap-2">
                          <div className="flex items-baseline gap-2.5">
                            <span className="font-mono-tabular text-base font-semibold text-[#161412]">
                              {t.numero_ticket}
                            </span>
                            <span className="text-xs font-medium text-[#161412]">
                              {t.clientes?.usuarios?.nombre_completo ??
                                t.nombre_invitado ??
                                'Cliente'}
                            </span>
                            {t.estado === 'LLAMADO' ? (
                              <Badge tone="called">Llamado</Badge>
                            ) : null}
                          </div>
                          <div className="font-mono-tabular text-[11px] text-[#686056]">
                            #{t.posicion_cola ?? '-'} · {formatEtaMinutes(t.eta_minutos)} ·{' '}
                            {formatBob(t.precio_total)}
                          </div>
                        </div>
                        {renderTicketActions(t)}
                      </div>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(transferTicket)}
        onOpenChange={(open) => !open && setTransferTicket(null)}
      >
        <DialogContent title={`Transferir Ticket ${transferTicket?.numero_ticket ?? ''}`}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!transferTicket || !transferEmpId) return;
              actionMutation.mutate({
                ticketId: transferTicket.id,
                action: 'transferir',
                body: {
                  nuevo_empleado_id: transferEmpId,
                  motivo: 'Reasignación de sillón',
                },
              });
            }}
          >
            <div>
              <FieldLabel>Nuevo barbero destino</FieldLabel>
              <Select
                required
                value={transferEmpId}
                onChange={(e) => setTransferEmpId(e.target.value)}
              >
                <option value="">Elegir barbero...</option>
                {barbers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.nombre_publico}
                  </option>
                ))}
              </Select>
            </div>
            <Button type="submit" className="w-full" loading={actionMutation.isPending}>
              Confirmar Transferencia
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
