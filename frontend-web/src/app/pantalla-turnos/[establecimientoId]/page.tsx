'use client';

import * as React from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Volume2, VolumeX } from 'lucide-react';
import { colasApi } from '@/features/colas/api/colas.api';
import { connectAtelierSocket } from '@/core/infrastructure/ws/socket-client';
import { useSessionStore } from '@/core/infrastructure/state/session-store';

export default function PantallaTurnosTvPage() {
  const params = useParams<{ establecimientoId: string }>();
  const estId = params.establecimientoId;
  const queryClient = useQueryClient();
  const tokenAcceso = useSessionStore((s) => s.tokenAcceso);
  const [soundEnabled, setSoundEnabled] = React.useState(false);
  const [nowText, setNowText] = React.useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['pantalla-turnos', estId],
    queryFn: () => colasApi.pantallaTurnos(estId),
    enabled: Boolean(estId),
    refetchInterval: 8000,
  });

  React.useEffect(() => {
    const updateClock = () => {
      setNowText(
        new Date().toLocaleTimeString('es-BO', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 15_000);
    return () => clearInterval(timer);
  }, []);

  React.useEffect(() => {
    if (!tokenAcceso || !estId) return;
    return connectAtelierSocket({
      token: tokenAcceso,
      establecimientoId: estId,
      queryClient,
      onEvent: () => {
        if (soundEnabled && typeof window !== 'undefined' && 'AudioContext' in window) {
          try {
            const ctx = new window.AudioContext();
            const osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(587.33, ctx.currentTime);
            osc.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.18);
          } catch {
            // ignore
          }
        }
      },
    });
  }, [tokenAcceso, estId, queryClient, soundEnabled]);

  const llamados = data?.llamados_y_en_atencion ?? [];
  const espera = data?.en_espera ?? [];

  return (
    <div className="flex min-h-screen flex-col bg-[#100E0C] px-6 py-8 text-[#F5F0E8] sm:px-12">
      <header className="flex items-end justify-between border-b border-[#F5F0E8]/10 pb-6">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-[#D3A86A]">
            Recepción &amp; Sillones
          </p>
          <h1 className="font-display mt-1 text-4xl font-medium tracking-tight sm:text-5xl">
            Turnos en Sala
          </h1>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#F5F0E8]/15 bg-[#191613] px-4 py-2 text-xs text-[#F5F0E8]/80 hover:border-[#D3A86A]"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-[#D3A86A]" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
            {soundEnabled ? 'Timbre activo' : 'Silencio'}
          </button>
          <span className="font-mono-tabular text-3xl font-medium text-[#D3A86A]">
            {nowText}
          </span>
        </div>
      </header>

      {isLoading ? (
        <div className="py-24 text-center text-sm tracking-widest text-[#F5F0E8]/50">
          Sincronizando sala...
        </div>
      ) : (
        <div className="mt-8 grid flex-1 gap-8 lg:grid-cols-12">
          <section className="lg:col-span-7">
            <h2 className="mb-4 text-xs font-medium uppercase tracking-[0.22em] text-[#D3A86A]">
              Pasar a Sillón / En Atención
            </h2>
            <div className="space-y-4">
              {llamados.length === 0 ? (
                <div className="rounded-lg border border-[#F5F0E8]/10 bg-[#191613] p-10 text-center text-sm text-[#F5F0E8]/55">
                  No hay boletos llamados en este momento.
                </div>
              ) : (
                llamados.map((t) => {
                  const isCalled = t.estado === 'LLAMADO';
                  const clienteNombre =
                    t.clientes?.usuarios?.nombre_completo ??
                    t.nombre_invitado ??
                    'Cliente';
                  return (
                    <div
                      key={t.id}
                      className={`flex items-center justify-between rounded-lg border p-6 transition-colors ${
                        isCalled
                          ? 'border-[#D3A86A]/70 bg-[#231D17]'
                          : 'border-[#F5F0E8]/10 bg-[#191613]'
                      }`}
                    >
                      <div>
                        <p className="font-mono-tabular text-5xl font-semibold tracking-tight text-[#D3A86A]">
                          {t.numero_ticket}
                        </p>
                        <p className="mt-1.5 text-lg font-medium text-[#F5F0E8]">
                          {clienteNombre}
                        </p>
                      </div>
                      <div className="text-right">
                        <span
                          className={`inline-block rounded-full px-3.5 py-1 text-xs font-medium ${
                            isCalled
                              ? 'bg-[#D3A86A] text-[#100E0C]'
                              : 'bg-[#294D3E] text-[#F5F0E8]'
                          }`}
                        >
                          {isCalled ? 'Pasar a sillón' : 'En atención'}
                        </span>
                        <p className="mt-2 text-sm text-[#F5F0E8]/70">
                          {t.empleados?.nombre_publico ?? 'Barbero'}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          <section className="lg:col-span-5">
            <h2 className="mb-4 text-xs font-medium uppercase tracking-[0.22em] text-[#F5F0E8]/60">
              Próximos en Espera ({espera.length})
            </h2>
            <div className="divide-y divide-[#F5F0E8]/10 rounded-lg border border-[#F5F0E8]/10 bg-[#191613]">
              {espera.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#F5F0E8]/55">
                  Atención inmediata disponible.
                </div>
              ) : (
                espera.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between px-5 py-4"
                  >
                    <div className="flex items-center gap-4">
                      <span className="font-mono-tabular text-2xl font-semibold text-[#F5F0E8]">
                        {t.numero_ticket}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-[#F5F0E8]">
                          {t.clientes?.usuarios?.nombre_completo ??
                            t.nombre_invitado ??
                            'Cliente'}
                        </p>
                        <p className="text-xs text-[#F5F0E8]/55">
                          {t.empleados?.nombre_publico ?? 'Por asignar'}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-sm font-medium text-[#D3A86A]">
                      #{t.posicion_cola ?? '-'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
