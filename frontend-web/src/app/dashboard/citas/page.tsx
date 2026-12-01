'use client';

import * as React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CalendarPlus, CheckSquare, XCircle } from 'lucide-react';
import { useSessionStore } from '@/core/infrastructure/state/session-store';
import { citasApi } from '@/features/citas/api/citas.api';
import { empleadosApi } from '@/features/empleados/api/empleados.api';
import { serviciosApi } from '@/features/servicios/api/servicios.api';
import { extractErrorMessage } from '@/core/infrastructure/http/api-envelope';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';
import { Input, Select, FieldLabel } from '@/shared/ui/input';
import { Dialog, DialogContent, DialogTrigger } from '@/shared/ui/dialog';
import { LoadingLedger, ErrorBanner, EmptyState } from '@/shared/ui/data-state';

export default function CitasDashboardPage() {
  const queryClient = useQueryClient();
  const estId = useSessionStore((s) => s.activeEstablecimientoId);
  const [openNew, setOpenNew] = React.useState(false);
  const [empleadoId, setEmpleadoId] = React.useState('');
  const [servicioId, setServicioId] = React.useState('');
  const [fechaHora, setFechaHora] = React.useState('2026-12-05T10:00');
  const [nombreInvitado, setNombreInvitado] = React.useState('');
  const [telefonoInvitado, setTelefonoInvitado] = React.useState('');
  const [errMsg, setErrMsg] = React.useState<string | null>(null);

  const { data: citas, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['citas', estId],
    queryFn: () => citasApi.listar(estId!),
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
    mutationFn: () => {
      const selectedSrv = (servicios ?? []).find((s) => s.id === servicioId);
      const duracionMin = selectedSrv?.duracion_base_min ?? 30;
      const inicioDate = new Date(`${fechaHora}:00-04:00`);
      const finDate = new Date(inicioDate.getTime() + duracionMin * 60_000);
      return citasApi.crear({
        establecimiento_id: estId!,
        empleado_id: empleadoId,
        inicio_programado: inicioDate.toISOString(),
        fin_programado: finDate.toISOString(),
        nombre_invitado: nombreInvitado || undefined,
        telefono_invitado: telefonoInvitado || undefined,
        notas: selectedSrv ? `Servicio: ${selectedSrv.nombre}` : undefined,
      });
    },
    onSuccess: () => {
      setOpenNew(false);
      setErrMsg(null);
      setNombreInvitado('');
      setTelefonoInvitado('');
      void queryClient.invalidateQueries({ queryKey: ['citas', estId] });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  const checkinMutation = useMutation({
    mutationFn: (id: string) => citasApi.checkin(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['citas', estId] });
      void queryClient.invalidateQueries({ queryKey: ['colas', estId] });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  const cancelarMutation = useMutation({
    mutationFn: (id: string) => citasApi.cancelar(id, 'Cancelado desde agenda'),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['citas', estId] });
    },
  });

  if (!estId) {
    return (
      <EmptyState
        title="Selecciona una sucursal"
        description="Elige una sucursal para revisar y agendar citas."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E4DDD0] pb-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#B08752]">
            Reservas con Exclusión GiST
          </p>
          <h1 className="font-display mt-1 text-3xl font-medium text-[#161412]">
            Agenda de Citas
          </h1>
        </div>

        <Dialog open={openNew} onOpenChange={setOpenNew}>
          <DialogTrigger asChild>
            <Button variant="primary">
              <CalendarPlus className="h-4 w-4" />
              Agendar Cita
            </Button>
          </DialogTrigger>
          <DialogContent title="Nueva Cita Programada">
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                crearMutation.mutate();
              }}
            >
              <div>
                <FieldLabel>Barbero</FieldLabel>
                <Select
                  required
                  value={empleadoId}
                  onChange={(e) => setEmpleadoId(e.target.value)}
                >
                  <option value="">Selecciona barbero...</option>
                  {(empleados ?? []).map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.nombre_publico}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <FieldLabel hint="Define la duración del bloque">Servicio referencial</FieldLabel>
                <Select
                  value={servicioId}
                  onChange={(e) => setServicioId(e.target.value)}
                >
                  <option value="">Bloque estándar (30 min)</option>
                  {(servicios ?? []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre} ({s.duracion_base_min} min)
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <FieldLabel>Fecha y hora de inicio</FieldLabel>
                <Input
                  type="datetime-local"
                  required
                  value={fechaHora}
                  onChange={(e) => setFechaHora(e.target.value)}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel>Cliente</FieldLabel>
                  <Input
                    value={nombreInvitado}
                    onChange={(e) => setNombreInvitado(e.target.value)}
                    placeholder="Luis Cita"
                  />
                </div>
                <div>
                  <FieldLabel>Teléfono</FieldLabel>
                  <Input
                    value={telefonoInvitado}
                    onChange={(e) => setTelefonoInvitado(e.target.value)}
                    placeholder="+59170000002"
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" loading={crearMutation.isPending}>
                Confirmar Reserva
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {errMsg ? <ErrorBanner error={new Error(errMsg)} /> : null}
      {isError ? <ErrorBanner error={error} onRetry={() => void refetch()} /> : null}

      {isLoading ? (
        <LoadingLedger label="Cargando citas programadas..." />
      ) : !citas || citas.length === 0 ? (
        <EmptyState
          title="Sin citas agendadas"
          description="Aún no hay reservas registradas en esta sucursal."
        />
      ) : (
        <div className="divide-y divide-[#EFEAE0] rounded-lg border border-[#E4DDD0] bg-[#FFFFFF]">
          {citas.map((cita) => (
            <div
              key={cita.id}
              className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono-tabular text-sm font-semibold text-[#161412]">
                    {new Date(cita.inicio_programado).toLocaleString('es-BO')}
                  </span>
                  <Badge tone={cita.estado === 'PROGRAMADA' ? 'open' : 'neutral'}>
                    {cita.estado}
                  </Badge>
                </div>
                <p className="mt-1 text-sm font-medium text-[#161412]">
                  {cita.clientes?.usuarios?.nombre_completo ??
                    cita.nombre_invitado ??
                    'Cliente reservado'}
                </p>
                <p className="text-xs text-[#686056]">
                  Barbero: {cita.empleados?.nombre_publico ?? cita.empleado_id.slice(0, 8)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {cita.estado === 'PROGRAMADA' || cita.estado === 'CONFIRMADA' ? (
                  <>
                    <Button
                      size="sm"
                      variant="forest"
                      onClick={() => checkinMutation.mutate(cita.id)}
                      loading={checkinMutation.isPending}
                    >
                      <CheckSquare className="h-3.5 w-3.5" />
                      Check-in a Cola
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-[#9B362E]"
                      onClick={() => cancelarMutation.mutate(cita.id)}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancelar
                    </Button>
                  </>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
