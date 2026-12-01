'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AtelierNavbar } from '@/shared/layouts/atelier-navbar';
import { clientesApi } from '@/features/clientes/api/clientes.api';
import { authApi } from '@/features/auth/api/auth.api';
import { usePerfilUsuario } from '@/features/auth/hooks/use-auth';
import { useSessionStore } from '@/core/infrastructure/state/session-store';
import { formatBob } from '@/core/domain/money';
import { extractErrorMessage } from '@/core/infrastructure/http/api-envelope';
import { LoyaltyPunchCard } from '@/shared/ui/loyalty-punch-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Input, FieldLabel } from '@/shared/ui/input';
import { LoadingLedger, EmptyState, ErrorBanner } from '@/shared/ui/data-state';

export default function MiCuentaPage() {
  const queryClient = useQueryClient();
  const tokenAcceso = useSessionStore((s) => s.tokenAcceso);
  const { data: perfil, isLoading: loadingPerfil } = usePerfilUsuario();

  const [nombre, setNombre] = React.useState('');
  const [telefono, setTelefono] = React.useState('');
  const [claveActual, setClaveActual] = React.useState('');
  const [claveNueva, setClaveNueva] = React.useState('');
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [errMsg, setErrMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (perfil) {
      setNombre(perfil.nombre_completo ?? '');
      setTelefono(perfil.telefono ?? '');
    }
  }, [perfil]);

  const { data: historial } = useQuery({
    queryKey: ['clientes', 'historial'],
    queryFn: () => clientesApi.historialAtenciones(1, 20),
    enabled: Boolean(tokenAcceso),
  });

  const { data: cupones } = useQuery({
    queryKey: ['clientes', 'cupones'],
    queryFn: () => clientesApi.misCupones(),
    enabled: Boolean(tokenAcceso),
  });

  const updatePerfilMutation = useMutation({
    mutationFn: () =>
      authApi.actualizarPerfil({
        nombre_completo: nombre,
        telefono: telefono || undefined,
      }),
    onSuccess: () => {
      setErrMsg(null);
      setFeedback('Perfil actualizado.');
      void queryClient.invalidateQueries({ queryKey: ['auth', 'perfil'] });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  const cambiarClaveMutation = useMutation({
    mutationFn: () =>
      authApi.cambiarClave({
        clave_actual: claveActual,
        clave_nueva: claveNueva,
      }),
    onSuccess: () => {
      setErrMsg(null);
      setClaveActual('');
      setClaveNueva('');
      setFeedback('Contraseña actualizada correctamente.');
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  const completadas = (historial ?? []).filter(
    (h) => h.estado === 'COMPLETADO' || !h.estado,
  ).length;

  return (
    <div className="min-h-screen bg-[#F7F4EE]">
      <AtelierNavbar />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {!tokenAcceso ? (
          <EmptyState
            title="Inicia sesión para ver tu pase y fidelidad"
            description="Accede con tu cuenta de cliente para revisar tus cortes acumulados, cupones e historial."
            action={
              <Link href="/login">
                <Button>Iniciar Sesión</Button>
              </Link>
            }
          />
        ) : loadingPerfil ? (
          <LoadingLedger label="Cargando perfil del cliente..." />
        ) : (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 border-b border-[#E4DDD0] pb-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#B08752]">
                  Cliente Global Maison Barbe
                </p>
                <h1 className="font-display mt-1 text-4xl font-medium text-[#161412]">
                  {perfil?.nombre_completo ?? 'Mi Cuenta'}
                </h1>
                <p className="text-xs text-[#686056]">{perfil?.correo}</p>
              </div>
              <Link href="/explorar">
                <Button variant="secondary">Explorar Barberías Cercanas</Button>
              </Link>
            </div>

            {errMsg ? <ErrorBanner error={new Error(errMsg)} /> : null}
            {feedback ? (
              <div className="rounded-md bg-[#294D3E]/12 px-4 py-2.5 text-xs font-medium text-[#294D3E]">
                {feedback}
              </div>
            ) : null}

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-5">
                <LoyaltyPunchCard completedCount={completadas} />

                <Card>
                  <CardHeader>
                    <CardTitle>Mis Cupones Disponibles</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {!cupones || cupones.length === 0 ? (
                      <p className="text-xs text-[#686056]">
                        Aún no tienes cupones emitidos.
                      </p>
                    ) : (
                      cupones.map((c) => (
                        <div
                          key={c.id}
                          className="flex items-center justify-between rounded-md border border-[#E4DDD0] bg-[#F7F4EE] p-3"
                        >
                          <div>
                            <p className="font-mono-tabular text-sm font-bold text-[#161412]">
                              {c.codigo ?? c.codigo_cupon}
                            </p>
                            <p className="text-[11px] text-[#686056]">
                              Descuento: {c.porcentaje_descuento ?? 100}%
                            </p>
                          </div>
                          <Badge tone={c.estado === 'DISPONIBLE' ? 'open' : 'neutral'}>
                            {c.estado}
                          </Badge>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Editar Perfil &amp; Seguridad</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <form
                      className="space-y-3"
                      onSubmit={(e) => {
                        e.preventDefault();
                        updatePerfilMutation.mutate();
                      }}
                    >
                      <div>
                        <FieldLabel>Nombre completo</FieldLabel>
                        <Input
                          required
                          value={nombre}
                          onChange={(e) => setNombre(e.target.value)}
                        />
                      </div>
                      <div>
                        <FieldLabel>Teléfono</FieldLabel>
                        <Input
                          value={telefono}
                          onChange={(e) => setTelefono(e.target.value)}
                        />
                      </div>
                      <Button
                        type="submit"
                        size="sm"
                        loading={updatePerfilMutation.isPending}
                      >
                        Guardar Perfil
                      </Button>
                    </form>

                    <form
                      className="space-y-3 border-t border-[#EFEAE0] pt-4"
                      onSubmit={(e) => {
                        e.preventDefault();
                        cambiarClaveMutation.mutate();
                      }}
                    >
                      <div>
                        <FieldLabel>Contraseña actual</FieldLabel>
                        <Input
                          type="password"
                          required
                          value={claveActual}
                          onChange={(e) => setClaveActual(e.target.value)}
                        />
                      </div>
                      <div>
                        <FieldLabel>Nueva contraseña</FieldLabel>
                        <Input
                          type="password"
                          required
                          minLength={8}
                          value={claveNueva}
                          onChange={(e) => setClaveNueva(e.target.value)}
                        />
                      </div>
                      <Button
                        type="submit"
                        variant="outline"
                        size="sm"
                        loading={cambiarClaveMutation.isPending}
                      >
                        Cambiar Contraseña
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </div>

              <Card className="lg:col-span-7">
                <CardHeader>
                  <CardTitle>Historial de Atenciones</CardTitle>
                </CardHeader>
                <CardContent>
                  {!historial || historial.length === 0 ? (
                    <EmptyState
                      title="Sin atenciones registradas"
                      description="Cuando completes un turno en cualquier barbería del ecosistema aparecerá aquí."
                    />
                  ) : (
                    <div className="divide-y divide-[#EFEAE0]">
                      {historial.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-4 py-3 text-sm"
                        >
                          <div>
                            <p className="font-medium text-[#161412]">
                              {item.establecimientos?.nombre ?? 'Barbería'}
                            </p>
                            <p className="font-mono-tabular text-xs text-[#686056]">
                              Ticket {item.numero_ticket ?? item.id.slice(0, 8)} ·{' '}
                              {new Date(item.creado_en).toLocaleDateString('es-BO')}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <Badge tone="neutral">{item.estado ?? 'REGISTRADO'}</Badge>
                            {item.precio_total !== undefined ? (
                              <span className="font-mono-tabular font-semibold">
                                {formatBob(item.precio_total)}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
