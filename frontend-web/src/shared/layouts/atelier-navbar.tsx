'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { useSessionStore } from '@/core/infrastructure/state/session-store';
import { httpClient } from '@/core/infrastructure/http/axios-client';
import { API_ENDPOINTS } from '@/core/infrastructure/http/endpoints';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/utils/cn';

export function AtelierNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { tokenAcceso, claims, profile, clearSession } = useSessionStore();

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

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4DDD0] bg-[#F7F4EE]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-8">
        <div className="flex items-center gap-10">
          <Link href="/" className="group flex items-baseline gap-2.5">
            <span className="font-display text-2xl font-semibold tracking-tight text-[#161412]">
              Maison Barbe
            </span>
            <span className="hidden text-[10px] uppercase tracking-[0.26em] text-[#B08752] sm:inline">
              Atelier
            </span>
          </Link>

          <nav className="hidden items-center gap-7 md:flex">
            <Link
              href="/explorar"
              className={cn(
                'text-xs tracking-wide transition-colors',
                pathname.startsWith('/explorar')
                  ? 'font-semibold text-[#161412]'
                  : 'text-[#686056] hover:text-[#161412]',
              )}
            >
              Explorar Mapa
            </Link>
            {tokenAcceso ? (
              <>
                <Link
                  href="/mi-cuenta"
                  className={cn(
                    'text-xs tracking-wide transition-colors',
                    pathname.startsWith('/mi-cuenta')
                      ? 'font-semibold text-[#161412]'
                      : 'text-[#686056] hover:text-[#161412]',
                  )}
                >
                  Mi Tarjeta
                </Link>
                <Link
                  href="/dashboard"
                  className="text-xs tracking-wide text-[#686056] transition-colors hover:text-[#161412]"
                >
                  Gestión de Estudio
                </Link>
                {claims?.es_admin_global ? (
                  <Link
                    href="/superadmin"
                    className="text-xs font-medium tracking-wide text-[#B08752] hover:text-[#96703F]"
                  >
                    SuperAdmin
                  </Link>
                ) : null}
              </>
            ) : null}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {tokenAcceso ? (
            <>
              <span className="hidden text-xs text-[#686056] sm:inline">
                {profile?.nombre_completo ?? claims?.correo}
              </span>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                <LogOut className="h-3.5 w-3.5" />
                Salir
              </Button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Ingresar
                </Button>
              </Link>
              <Link href="/registro">
                <Button variant="primary" size="sm">
                  Reservar
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
