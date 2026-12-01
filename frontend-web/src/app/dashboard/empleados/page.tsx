'use client';

import * as React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Power, Clock, CalendarOff } from 'lucide-react';
import { useSessionStore } from '@/core/infrastructure/state/session-store';
import { empleadosApi, type EmpleadoItem } from '@/features/empleados/api/empleados.api';
import { extractErrorMessage } from '@/core/infrastructure/http/api-envelope';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';
import { Input, Select, FieldLabel } from '@/shared/ui/input';
import { Dialog, DialogContent, DialogTrigger } from '@/shared/ui/dialog';
import { LoadingLedger, ErrorBanner, EmptyState } from '@/shared/ui/data-state';

const DIAS_SEMANA = [
  { value: 1, label: 'Lunes' },
  { value: 2, label: 'Martes' },
  { value: 3, label: 'Miércoles' },
  { value: 4, label: 'Jueves' },
  { value: 5, label: 'Viernes' },
  { value: 6, label: 'Sábado' },
  { value: 0, label: 'Domingo' },
];

export default function EmpleadosDashboardPage() {
  const queryClient = useQueryClient();
  const estId = useSessionStore((s) => s.activeEstablecimientoId);
  const [open, setOpen] = React.useState(false);
  const [nombres, setNombres] = React.useState('');
  const [apellidos, setApellidos] = React.useState('');
  const [nombrePublico, setNombrePublico] = React.useState('');
  const [especialidad, setEspecialidad] = React.useState('');
  const [errMsg, setErrMsg] = React.useState<string | null>(null);

  const [scheduleEmp, setScheduleEmp] = React.useState<EmpleadoItem | null>(null);
  const [diaSemana, setDiaSemana] = React.useState(1);
  const [horaInicio, setHoraInicio] = React.useState('09:00');
  const [horaFin, setHoraFin] = React.useState('13:00');

  const [absenceEmp, setAbsenceEmp] = React.useState<EmpleadoItem | null>(null);
  const [tipoAusencia, setTipoAusencia] = React.useState('PERMISO');
  const [iniciaEn, setIniciaEn] = React.useState('2026-12-01T14:00');
  const [terminaEn, setTerminaEn] = React.useState('2026-12-01T18:00');
  const [notasAusencia, setNotasAusencia] = React.useState('');

  const { data: empleados, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['empleados'],
    queryFn: () => empleadosApi.listar(),
  });

  const { data: horarios } = useQuery({
    queryKey: ['empleados', 'horarios', scheduleEmp?.id],
    queryFn: () => empleadosApi.listarHorarios(scheduleEmp!.id),
    enabled: Boolean(scheduleEmp?.id),
  });

  const { data: ausencias } = useQuery({
    queryKey: ['empleados', 'ausencias', absenceEmp?.id],
    queryFn: () => empleadosApi.listarAusencias(absenceEmp!.id),
    enabled: Boolean(absenceEmp?.id),
  });

  const crearMutation = useMutation({
    mutationFn: () =>
      empleadosApi.crear({
        nombres,
        apellidos,
        nombre_publico: nombrePublico,
        especialidad: especialidad || undefined,
        establecimiento_ids: estId ? [estId] : undefined,
      }),
    onSuccess: () => {
      setOpen(false);
      setNombres('');
      setApellidos('');
      setNombrePublico('');
      setEspecialidad('');
      void queryClient.invalidateQueries({ queryKey: ['empleados'] });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  const toggleColaMutation = useMutation({
    mutationFn: ({ id, next }: { id: string; next: boolean }) =>
      empleadosApi.cambiarDisponibilidadCola(id, next),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['empleados'] });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  const crearHorarioMutation = useMutation({
    mutationFn: () =>
      empleadosApi.crearHorario(scheduleEmp!.id, {
        establecimiento_id: estId!,
        dia_semana: diaSemana,
        hora_inicio: horaInicio,
        hora_fin: horaFin,
        es_descanso: false,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['empleados', 'horarios', scheduleEmp?.id],
      });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  const crearAusenciaMutation = useMutation({
    mutationFn: () =>
      empleadosApi.crearAusencia(absenceEmp!.id, {
        establecimiento_id: estId!,
        tipo_ausencia: tipoAusencia,
        inicia_en: `${iniciaEn}:00-04:00`,
        termina_en: `${terminaEn}:00-04:00`,
        notas: notasAusencia || undefined,
      }),
    onSuccess: () => {
      setNotasAusencia('');
      void queryClient.invalidateQueries({
        queryKey: ['empleados', 'ausencias', absenceEmp?.id],
      });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#D9CFC0] pb-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A67C46]">
            Estaciones Autónomas
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#181411]">
            Barberos, Estilistas &amp; Horarios
          </h1>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="secondary">
              <Plus className="h-4 w-4" />
              Nuevo Especialista
            </Button>
          </DialogTrigger>
          <DialogContent title="Registrar Barbero / Estilista">
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                crearMutation.mutate();
              }}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel>Nombres</FieldLabel>
                  <Input required value={nombres} onChange={(e) => setNombres(e.target.value)} />
                </div>
                <div>
                  <FieldLabel>Apellidos</FieldLabel>
                  <Input
                    required
                    value={apellidos}
                    onChange={(e) => setApellidos(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <FieldLabel>Nombre público en cartelera</FieldLabel>
                <Input
                  required
                  placeholder="Diego Q. (Master Fade)"
                  value={nombrePublico}
                  onChange={(e) => setNombrePublico(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Especialidad</FieldLabel>
                <Input
                  placeholder="Skin Fade & Barba"
                  value={especialidad}
                  onChange={(e) => setEspecialidad(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" loading={crearMutation.isPending}>
                Registrar Especialista
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {errMsg ? <ErrorBanner error={new Error(errMsg)} /> : null}
      {isError ? <ErrorBanner error={error} onRetry={() => void refetch()} /> : null}

      {isLoading ? (
        <LoadingLedger label="Cargando equipo..." />
      ) : !empleados || empleados.length === 0 ? (
        <EmptyState
          title="Sin especialistas registrados"
          description="Agrega barberos o estilistas para habilitar turnos en cola."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {empleados.map((emp) => (
            <Card key={emp.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-2">
                <div>
                  <CardTitle>{emp.nombre_publico}</CardTitle>
                  <p className="text-xs text-[#5E554B]">
                    {emp.especialidad ?? 'Barbería & Estilismo'}
                  </p>
                </div>
                <Badge tone={emp.disponible_para_cola ? 'open' : 'neutral'}>
                  {emp.disponible_para_cola ? 'En cola' : 'Pausado'}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <span className="block text-[#5E554B]">
                  {emp.nombres} {emp.apellidos}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      toggleColaMutation.mutate({
                        id: emp.id,
                        next: !emp.disponible_para_cola,
                      })
                    }
                  >
                    <Power className="h-3.5 w-3.5 text-[#A67C46]" />
                    {emp.disponible_para_cola ? 'Pausar' : 'Activar'}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setScheduleEmp(emp)}
                  >
                    <Clock className="h-3.5 w-3.5 text-[#A67C46]" />
                    Horarios
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setAbsenceEmp(emp)}
                  >
                    <CalendarOff className="h-3.5 w-3.5 text-[#A67C46]" />
                    Ausencias
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Horarios Partidos */}
      <Dialog
        open={Boolean(scheduleEmp)}
        onOpenChange={(o) => !o && setScheduleEmp(null)}
      >
        <DialogContent title={`Horarios — ${scheduleEmp?.nombre_publico ?? ''}`}>
          <div className="space-y-4">
            <div className="divide-y divide-[#ECE5D8] rounded-sm border border-[#D9CFC0] bg-[#F6F2EA] px-3">
              {(horarios ?? []).length === 0 ? (
                <p className="py-3 text-xs text-[#5E554B]">Sin bloques horarios.</p>
              ) : (
                (horarios ?? []).map((h) => (
                  <div key={h.id} className="flex justify-between py-2 text-xs">
                    <span>
                      {DIAS_SEMANA.find((d) => d.value === h.dia_semana)?.label ??
                        `Día ${h.dia_semana}`}
                    </span>
                    <span className="font-mono-tabular font-semibold">
                      {h.hora_inicio} – {h.hora_fin}
                    </span>
                  </div>
                ))
              )}
            </div>

            {estId ? (
              <form
                className="space-y-3 border-t border-[#ECE5D8] pt-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  crearHorarioMutation.mutate();
                }}
              >
                <div>
                  <FieldLabel>Día</FieldLabel>
                  <Select
                    value={String(diaSemana)}
                    onChange={(e) => setDiaSemana(Number(e.target.value))}
                  >
                    {DIAS_SEMANA.map((d) => (
                      <option key={d.value} value={d.value}>
                        {d.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel>Inicio</FieldLabel>
                    <Input
                      type="time"
                      value={horaInicio}
                      onChange={(e) => setHoraInicio(e.target.value)}
                    />
                  </div>
                  <div>
                    <FieldLabel>Fin</FieldLabel>
                    <Input
                      type="time"
                      value={horaFin}
                      onChange={(e) => setHoraFin(e.target.value)}
                    />
                  </div>
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  loading={crearHorarioMutation.isPending}
                >
                  Agregar Bloque Horario
                </Button>
              </form>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal Ausencias */}
      <Dialog
        open={Boolean(absenceEmp)}
        onOpenChange={(o) => !o && setAbsenceEmp(null)}
      >
        <DialogContent title={`Ausencias — ${absenceEmp?.nombre_publico ?? ''}`}>
          <div className="space-y-4">
            <div className="divide-y divide-[#ECE5D8] rounded-sm border border-[#D9CFC0] bg-[#F6F2EA] px-3">
              {(ausencias ?? []).length === 0 ? (
                <p className="py-3 text-xs text-[#5E554B]">Sin ausencias registradas.</p>
              ) : (
                (ausencias ?? []).map((a) => (
                  <div key={a.id} className="py-2 text-xs">
                    <p className="font-semibold">{a.tipo_ausencia}</p>
                    <p className="font-mono-tabular text-[11px] text-[#5E554B]">
                      {new Date(a.inicia_en).toLocaleString('es-BO')} →{' '}
                      {new Date(a.termina_en).toLocaleString('es-BO')}
                    </p>
                  </div>
                ))
              )}
            </div>

            {estId ? (
              <form
                className="space-y-3 border-t border-[#ECE5D8] pt-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  crearAusenciaMutation.mutate();
                }}
              >
                <div>
                  <FieldLabel>Tipo de ausencia</FieldLabel>
                  <Select
                    value={tipoAusencia}
                    onChange={(e) => setTipoAusencia(e.target.value)}
                  >
                    <option value="PERMISO">Permiso</option>
                    <option value="VACACIONES">Vacaciones</option>
                    <option value="BAJA_MEDICA">Baja médica</option>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel>Desde</FieldLabel>
                    <Input
                      type="datetime-local"
                      value={iniciaEn}
                      onChange={(e) => setIniciaEn(e.target.value)}
                    />
                  </div>
                  <div>
                    <FieldLabel>Hasta</FieldLabel>
                    <Input
                      type="datetime-local"
                      value={terminaEn}
                      onChange={(e) => setTerminaEn(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <FieldLabel>Notas</FieldLabel>
                  <Input
                    value={notasAusencia}
                    onChange={(e) => setNotasAusencia(e.target.value)}
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  loading={crearAusenciaMutation.isPending}
                >
                  Registrar Ausencia
                </Button>
              </form>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
