'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Scissors,
  Calendar,
  CreditCard,
  Package,
  Sparkles,
  Users,
  Award,
  BarChart3,
  Camera,
  Settings,
  Tv,
  LogOut,
  Building2,
  Shield,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSessionStore } from '@/core/infrastructure/state/session-store';
import { connectAtelierSocket } from '@/core/infrastructure/ws/socket-client';
import { negocioApi } from '@/features/rbac-negocio/api/negocio.api';
import { geoApi } from '@/features/geo/api/geo.api';
import { httpClient } from '@/core/infrastructure/http/axios-client';
import { API_ENDPOINTS } from '@/core/infrastructure/http/endpoints';
import { Button } from '@/shared/ui/button';
import { Input, Select } from '@/shared/ui/input';
import { Badge } from '@/shared/ui/badge';
import { cn } from '@/shared/utils/cn';

const NAV_GROUPS = [
  {
    title: 'Operación Diaria',
    items: [
      { href: '/dashboard', label: 'Resumen', icon: LayoutDashboard },
      { href: '/dashboard/colas', label: 'Sillones & Cola', icon: Scissors },
      { href: '/dashboard/citas', label: 'Agenda Citas', icon: Calendar },
      { href: '/dashboard/caja', label: 'Caja & POS', icon: CreditCard },
    ],
  },
  {
    title: 'Estudio & Catálogo',
    items: [
      { href: '/dashboard/servicios', label: 'Servicios', icon: Sparkles },
      { href: '/dashboard/empleados', label: 'Equipo & Horarios', icon: Users },
      { href: '/dashboard/inventario', label: 'Inventario & Kárdex', icon: Package },
      { href: '/dashboard/social', label: 'Lookbook Social', icon: Camera },
    ],
  },
  {
    title: 'Finanzas & Control',
    items: [
      { href: '/dashboard/comisiones', label: 'Comisiones', icon: Award },
      { href: '/dashboard/reportes', label: 'Reportes BI', icon: BarChart3 },
      { href: '/dashboard/configuracion', label: 'RBAC & Sucursal', icon: Settings },
    ],
  },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();

  const {
    hydrated,
    tokenAcceso,
    claims,
    profile,
    activeNegocioId,
    activeEstablecimientoId,
    setWorkspace,
    setActiveEstablecimientoId,
    clearSession,
  } = useSessionStore();

  const [manualNegocioId, setManualNegocioId] = React.useState('');
  const [wsConnected, setWsConnected] = React.useState(false);

  const { data: negocioActual } = useQuery({
    queryKey: ['negocios', 'actual', activeNegocioId],
    queryFn: () => negocioApi.obtenerActual(),
    enabled: Boolean(tokenAcceso && activeNegocioId),
  });

  const { data: establecimientos } = useQuery({
    queryKey: ['establecimientos', activeNegocioId],
    queryFn: () => negocioApi.listarEstablecimientos(),
    enabled: Boolean(tokenAcceso && activeNegocioId),
  });

  const { data: localesPublicos } = useQuery({
    queryKey: ['geo', 'buscar', 'workspace-selector'],
    queryFn: () => geoApi.buscarEstablecimientos({ limit: 20 }),
    enabled: Boolean(tokenAcceso && !activeNegocioId),
  });

  React.useEffect(() => {
    if (!establecimientos || establecimientos.length === 0) return;
    if (!activeEstablecimientoId && establecimientos[0]) {
      setActiveEstablecimientoId(establecimientos[0].id);
    }
  }, [establecimientos, activeEstablecimientoId, setActiveEstablecimientoId]);

  React.useEffect(() => {
    if (!tokenAcceso || !activeEstablecimientoId) {
      setWsConnected(false);
      return;
    }
    setWsConnected(true);
    const cleanup = connectAtelierSocket({
      token: tokenAcceso,
      establecimientoId: activeEstablecimientoId,
      queryClient,
    });
    return () => {
      cleanup();
      setWsConnected(false);
    };
  }, [tokenAcceso, activeEstablecimientoId, queryClient]);

  const handleLogout = async () => {
    try {
      await httpClient.post(API_ENDPOINTS.auth.logout);
    } catch {
      // ignore
    } finally {
      clearSession();
      router.push('/login');
    }
  };

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F4EE] text-xs tracking-widest text-[#686056]">
        Cargando estudio...
      </div>
    );
  }

  if (!tokenAcceso) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F4EE] px-4 text-center">
        <h1 className="font-display text-4xl font-medium text-[#161412]">
          Acceso de Estudio Requerido
        </h1>
        <p className="mt-2 text-sm text-[#686056]">
          Inicia sesión con tu cuenta de Dueño, Cajero o Barbero para gestionar la sucursal.
        </p>
        <Link href="/login" className="mt-5">
          <Button variant="primary">Ir a Iniciar Sesión</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#161412] lg:flex">
      {/* Dark Walnut Sidebar (Contraste real profesional estilo Squire / Boulevard) */}
      <aside className="flex w-full flex-col bg-[#151210] text-[#F5F0E8] lg:w-64 lg:shrink-0">
        <div className="flex h-16 items-center justify-between border-b border-[#F5F0E8]/10 px-5">
          <Link href="/" className="flex flex-col">
            <span className="font-display text-xl font-medium leading-none tracking-tight text-[#F5F0E8]">
              {negocioActual?.nombre ?? 'Maison Barbe'}
            </span>
            <span className="mt-1 text-[10px] uppercase tracking-[0.22em] text-[#D3A86A]">
              Consola de Estudio
            </span>
          </Link>
        </div>

        <nav className="flex gap-2 overflow-x-auto p-3 lg:flex-1 lg:flex-col lg:gap-5 lg:p-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="flex gap-1 lg:flex-col">
              <p className="hidden px-2.5 pb-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-[#F5F0E8]/40 lg:block">
                {group.title}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === '/dashboard'
                    ? pathname === '/dashboard'
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium transition-colors',
                      active
                        ? 'bg-[#B08752] text-[#FFFFFF]'
                        : 'text-[#F5F0E8]/70 hover:bg-[#F5F0E8]/8 hover:text-[#F5F0E8]',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="hidden border-t border-[#F5F0E8]/10 p-4 space-y-2 lg:block">
          {activeEstablecimientoId ? (
            <Link href={`/pantalla-turnos/${activeEstablecimientoId}`} target="_blank">
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start border-[#F5F0E8]/15 bg-transparent text-[#F5F0E8] hover:bg-[#F5F0E8]/10"
              >
                <Tv className="h-3.5 w-3.5 text-[#D3A86A]" />
                Abrir Pantalla TV
              </Button>
            </Link>
          ) : null}
          {claims?.es_admin_global ? (
            <Link href="/superadmin">
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start border-[#F5F0E8]/15 bg-transparent text-[#D3A86A] hover:bg-[#F5F0E8]/10"
              >
                <Shield className="h-3.5 w-3.5" />
                Consola SuperAdmin
              </Button>
            </Link>
          ) : null}
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[#E4DDD0] bg-[#FFFFFF]/95 px-4 py-3 backdrop-blur-md sm:px-8">
          <div className="flex flex-wrap items-center gap-3">
            {establecimientos && establecimientos.length > 0 ? (
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-[#B08752]" />
                <Select
                  value={activeEstablecimientoId ?? ''}
                  onChange={(e) => setActiveEstablecimientoId(e.target.value)}
                  className="h-8 w-52 text-xs font-medium"
                >
                  {establecimientos.map((est) => (
                    <option key={est.id} value={est.id}>
                      {est.nombre}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}

            <Badge tone={wsConnected ? 'open' : 'neutral'}>
              {wsConnected ? 'En vivo' : 'Sin conexión'}
            </Badge>
          </div>

          <div className="flex items-center gap-3">
            {activeNegocioId ? (
              <button
                type="button"
                onClick={() => {
                  queryClient.clear();
                  setWorkspace(null);
                }}
                className="cursor-pointer text-xs text-[#686056] hover:text-[#161412]"
              >
                Cambiar casa
              </button>
            ) : null}
            <span className="hidden text-xs font-medium text-[#161412] sm:inline">
              {profile?.nombre_completo ?? claims?.correo}
            </span>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" />
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8">
          {!activeNegocioId ? (
            <div className="mx-auto max-w-2xl rounded-lg border border-[#E4DDD0] bg-[#FFFFFF] p-6 shadow-xs">
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#B08752]">
                Espacio Multi-Tenant
              </p>
              <h2 className="font-display mt-1 text-3xl font-medium text-[#161412]">
                Selecciona tu Casa de Barbería
              </h2>
              <p className="mt-1 text-xs text-[#686056]">
                Elige un estudio donde tengas membresía activa para conectar tu consola.
              </p>

              {localesPublicos && localesPublicos.length > 0 ? (
                <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  {Array.from(
                    new Map(localesPublicos.map((l) => [l.negocio_id, l])).values(),
                  ).map((item) => (
                    <button
                      key={item.negocio_id}
                      type="button"
                      onClick={() => {
                        queryClient.clear();
                        setWorkspace({
                          negocio_id: item.negocio_id,
                          negocio_nombre: item.nombre,
                          establecimiento_id: item.id,
                          establecimiento_nombre: item.nombre,
                        });
                      }}
                      className="cursor-pointer rounded-md border border-[#E4DDD0] bg-[#F7F4EE] p-3.5 text-left transition-colors hover:border-[#B08752] hover:bg-[#FFFFFF]"
                    >
                      <p className="font-display text-lg font-medium">{item.nombre}</p>
                      <p className="font-mono-tabular mt-0.5 text-[11px] text-[#686056]">
                        {item.negocio_id}
                      </p>
                    </button>
                  ))}
                </div>
              ) : null}

              <form
                className="mt-5 flex gap-2 border-t border-[#EFEAE0] pt-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!manualNegocioId.trim()) return;
                  queryClient.clear();
                  setWorkspace({
                    negocio_id: manualNegocioId.trim(),
                    negocio_nombre: 'Negocio seleccionado',
                  });
                }}
              >
                <Input
                  value={manualNegocioId}
                  onChange={(e) => setManualNegocioId(e.target.value)}
                  placeholder="O ingresa el UUID de tu negocio (X-Business-Id)..."
                  className="font-mono-tabular text-xs"
                />
                <Button type="submit" variant="primary">
                  Conectar
                </Button>
              </form>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
