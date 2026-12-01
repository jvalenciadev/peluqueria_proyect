'use client';

import * as React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { negocioApi, type RolItem } from '@/features/rbac-negocio/api/negocio.api';
import { fidelidadApi } from '@/features/fidelidad/api/fidelidad.api';
import { useSessionStore } from '@/core/infrastructure/state/session-store';
import { extractErrorMessage } from '@/core/infrastructure/http/api-envelope';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';
import { Input, FieldLabel } from '@/shared/ui/input';
import { Dialog, DialogContent } from '@/shared/ui/dialog';
import { ErrorBanner } from '@/shared/ui/data-state';

export default function ConfiguracionDashboardPage() {
  const queryClient = useQueryClient();
  const estId = useSessionStore((s) => s.activeEstablecimientoId);
  const [descripcion, setDescripcion] = React.useState('');
  const [rolCodigo, setRolCodigo] = React.useState('');
  const [rolNombre, setRolNombre] = React.useState('');
  const [feriadoFecha, setFeriadoFecha] = React.useState('2026-12-25');
  const [feriadoNombre, setFeriadoNombre] = React.useState('');
  const [permRole, setPermRole] = React.useState<RolItem | null>(null);
  const [selectedPermIds, setSelectedPermIds] = React.useState<string[]>([]);
  const [errMsg, setErrMsg] = React.useState<string | null>(null);

  const { data: negocio } = useQuery({
    queryKey: ['negocios', 'actual'],
    queryFn: () => negocioApi.obtenerActual(),
  });

  const { data: roles } = useQuery({
    queryKey: ['rbac', 'roles'],
    queryFn: () => negocioApi.listarRoles(),
  });

  const { data: permisos } = useQuery({
    queryKey: ['rbac', 'permisos'],
    queryFn: () => negocioApi.listarPermisos(),
  });

  const { data: miembros } = useQuery({
    queryKey: ['rbac', 'miembros'],
    queryFn: () => negocioApi.listarMiembros(),
  });

  const { data: suscripcion } = useQuery({
    queryKey: ['suscripciones', 'actual'],
    queryFn: () => negocioApi.miSuscripcion(),
  });

  const { data: reglasFidelidad } = useQuery({
    queryKey: ['fidelidad', 'reglas'],
    queryFn: () => fidelidadApi.listarReglas(),
  });

  const { data: feriados } = useQuery({
    queryKey: ['establecimientos', 'feriados', estId],
    queryFn: () => negocioApi.listarFeriados(estId!),
    enabled: Boolean(estId),
  });

  React.useEffect(() => {
    if (negocio?.descripcion) setDescripcion(negocio.descripcion);
  }, [negocio]);

  const actualizarNegocioMutation = useMutation({
    mutationFn: () => negocioApi.actualizarActual({ descripcion }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['negocios', 'actual'] });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  const crearRolMutation = useMutation({
    mutationFn: () =>
      negocioApi.crearRol({
        codigo: rolCodigo.toUpperCase(),
        nombre: rolNombre,
      }),
    onSuccess: () => {
      setRolCodigo('');
      setRolNombre('');
      void queryClient.invalidateQueries({ queryKey: ['rbac', 'roles'] });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  const guardarPermisosMutation = useMutation({
    mutationFn: () =>
      negocioApi.actualizarPermisosRol(permRole!.id, selectedPermIds),
    onSuccess: () => {
      setPermRole(null);
      void queryClient.invalidateQueries({ queryKey: ['rbac', 'roles'] });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  const crearFeriadoMutation = useMutation({
    mutationFn: () =>
      negocioApi.crearFeriado(estId!, {
        fecha_feriado: feriadoFecha,
        nombre: feriadoNombre,
        esta_cerrado: true,
      }),
    onSuccess: () => {
      setFeriadoNombre('');
      void queryClient.invalidateQueries({
        queryKey: ['establecimientos', 'feriados', estId],
      });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  const eliminarFeriadoMutation = useMutation({
    mutationFn: (id: string) => negocioApi.eliminarFeriado(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['establecimientos', 'feriados', estId],
      });
    },
  });

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E4DDD0] pb-4">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#B08752]">
          Gobernanza, RBAC &amp; Suscripción SaaS
        </p>
        <h1 className="font-display mt-1 text-3xl font-medium text-[#161412]">
          Configuración del Negocio
        </h1>
      </div>

      {errMsg ? <ErrorBanner error={new Error(errMsg)} /> : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{negocio?.nombre ?? 'Mi Negocio'}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <FieldLabel>Descripción comercial</FieldLabel>
              <Input
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
              />
            </div>
            <Button
              onClick={() => actualizarNegocioMutation.mutate()}
              loading={actualizarNegocioMutation.isPending}
            >
              Guardar Perfil del Negocio
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Suscripción SaaS &amp; Feriados</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="flex items-center justify-between rounded-md bg-[#F7F4EE] p-3">
              <span>Estado de suscripción</span>
              <Badge tone="open">{String(suscripcion?.estado ?? 'ACTIVA')}</Badge>
            </div>
            <div>
              <p className="font-semibold uppercase tracking-wider text-[#686056]">
                Reglas de fidelidad ({reglasFidelidad?.length ?? 0})
              </p>
              {(reglasFidelidad ?? []).map((r) => (
                <p key={r.id} className="mt-1 text-[#161412]">
                  {r.nombre} — {r.servicios_requeridos} visitas ({r.porcentaje_descuento}%)
                </p>
              ))}
            </div>
            {estId ? (
              <div className="border-t border-[#EFEAE0] pt-3 space-y-2">
                <p className="font-semibold uppercase tracking-wider text-[#686056]">
                  Feriados de la sucursal
                </p>
                {(feriados ?? []).map((f) => (
                  <div key={f.id} className="flex items-center justify-between">
                    <span className="font-mono-tabular">
                      {f.fecha_feriado.slice(0, 10)} — {f.nombre}
                    </span>
                    <button
                      type="button"
                      onClick={() => eliminarFeriadoMutation.mutate(f.id)}
                      className="cursor-pointer text-[#9B362E]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                <form
                  className="flex gap-2 pt-1"
                  onSubmit={(e) => {
                    e.preventDefault();
                    crearFeriadoMutation.mutate();
                  }}
                >
                  <Input
                    type="date"
                    required
                    value={feriadoFecha}
                    onChange={(e) => setFeriadoFecha(e.target.value)}
                    className="h-8 w-36 text-xs"
                  />
                  <Input
                    required
                    placeholder="Nombre del feriado"
                    value={feriadoNombre}
                    onChange={(e) => setFeriadoNombre(e.target.value)}
                    className="h-8 text-xs"
                  />
                  <Button type="submit" size="sm" variant="outline">
                    Agregar
                  </Button>
                </form>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Roles RBAC ({roles?.length ?? 0})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="divide-y divide-[#EFEAE0]">
              {(roles ?? []).map((r) => (
                <div key={r.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <span className="font-semibold text-[#161412]">{r.nombre}</span>
                    <span className="ml-2 font-mono-tabular text-[#686056]">
                      ({r.codigo})
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setPermRole(r);
                      setSelectedPermIds([]);
                    }}
                  >
                    Permisos
                  </Button>
                </div>
              ))}
            </div>
            <form
              className="flex gap-2 border-t border-[#EFEAE0] pt-3"
              onSubmit={(e) => {
                e.preventDefault();
                crearRolMutation.mutate();
              }}
            >
              <Input
                required
                placeholder="CODIGO"
                value={rolCodigo}
                onChange={(e) => setRolCodigo(e.target.value)}
              />
              <Input
                required
                placeholder="Nombre del rol"
                value={rolNombre}
                onChange={(e) => setRolNombre(e.target.value)}
              />
              <Button type="submit" variant="outline">
                Crear
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Miembros del Negocio ({miembros?.length ?? 0})</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-[#EFEAE0]">
            {(miembros ?? []).map((m) => (
              <div key={m.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <p className="font-medium text-[#161412]">
                    {m.usuarios?.nombre_completo ?? m.usuario_id}
                  </p>
                  <p className="text-[#686056]">{m.usuarios?.correo}</p>
                </div>
                <Badge tone={m.esta_activo ? 'open' : 'neutral'}>
                  {m.roles?.codigo ?? 'MIEMBRO'}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Modal Matriz de Permisos */}
      <Dialog open={Boolean(permRole)} onOpenChange={(o) => !o && setPermRole(null)}>
        <DialogContent title={`Permisos — ${permRole?.nombre ?? ''}`}>
          <div className="space-y-4">
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {(permisos ?? []).map((p) => {
                const checked = selectedPermIds.includes(p.id);
                return (
                  <label
                    key={p.id}
                    className="flex cursor-pointer items-center justify-between rounded border border-[#EFEAE0] px-3 py-2 text-xs hover:bg-[#F7F4EE]"
                  >
                    <div>
                      <span className="font-mono-tabular font-semibold text-[#161412]">
                        {p.codigo}
                      </span>
                      {p.descripcion ? (
                        <p className="text-[11px] text-[#686056]">{p.descripcion}</p>
                      ) : null}
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedPermIds((prev) =>
                          checked ? prev.filter((x) => x !== p.id) : [...prev, p.id],
                        )
                      }
                    />
                  </label>
                );
              })}
            </div>
            <Button
              className="w-full"
              onClick={() => guardarPermisosMutation.mutate()}
              loading={guardarPermisosMutation.isPending}
            >
              Guardar Matriz de Permisos
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
