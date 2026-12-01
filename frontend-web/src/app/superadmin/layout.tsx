'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Shield,
  BarChart3,
  Building2,
  Package,
  Globe,
  FileSearch,
  Gift,
  LogOut,
} from 'lucide-react';
import { useSessionStore } from '@/core/infrastructure/state/session-store';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/utils/cn';

const SUPERADMIN_NAV = [
  { href: '/superadmin', label: 'Métricas SaaS', icon: BarChart3 },
  { href: '/superadmin/negocios', label: 'Negocios & Cuotas', icon: Building2 },
  { href: '/superadmin/planes', label: 'Planes SaaS', icon: Package },
  { href: '/superadmin/geo', label: 'Geografía', icon: Globe },
  { href: '/superadmin/auditoria', label: 'Auditoría & Outbox', icon: FileSearch },
  { href: '/superadmin/reembolsos', label: 'Reembolsos Fidelidad', icon: Gift },
];

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { hydrated, tokenAcceso, claims, clearSession } = useSessionStore();

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F2EA] text-xs uppercase tracking-widest text-[#5E554B]">
        Verificando credenciales globales...
      </div>
    );
  }

  if (!tokenAcceso || !claims?.es_admin_global) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F2EA] px-4 text-center">
        <Shield className="h-10 w-10 text-[#9E3B33]" />
        <h1 className="font-display mt-3 text-3xl font-semibold text-[#181411]">
          Acceso exclusivo SuperAdmin
        </h1>
        <p className="mt-1 text-sm text-[#5E554B]">
          Inicia sesión con una cuenta `es_admin_global = true`.
        </p>
        <Link href="/login" className="mt-5">
          <Button>Ir a Login</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F2EA] lg:flex">
      <aside className="flex w-full flex-col border-b border-[#D9CFC0] bg-[#181411] text-[#F5EFE6] lg:w-64 lg:shrink-0 lg:border-b-0">
        <div className="flex h-16 items-center gap-2.5 border-b border-[#2C2621] px-5">
          <Shield className="h-5 w-5 text-[#CFA463]" />
          <div>
            <span className="font-display block text-lg font-semibold leading-none">
              Atelier SaaS
            </span>
            <span className="block text-[10px] uppercase tracking-[0.2em] text-[#CFA463]">
              SuperAdmin Global
            </span>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-1 lg:flex-col">
          {SUPERADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/superadmin'
                ? pathname === '/superadmin'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex shrink-0 items-center gap-2.5 rounded-sm px-3 py-2 text-xs font-medium transition-colors',
                  active
                    ? 'bg-[#CFA463] text-[#181411]'
                    : 'text-[#F5EFE6]/75 hover:bg-[#2C2621] hover:text-[#F5EFE6]',
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-[#2C2621] p-4 space-y-2">
          <Link href="/" className="block text-xs text-[#F5EFE6]/70 hover:text-[#CFA463]">
            ← Volver al Escaparate
          </Link>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-[#F5EFE6]/80 hover:bg-[#2C2621] hover:text-[#F5EFE6]"
            onClick={() => {
              clearSession();
              router.push('/login');
            }}
          >
            <LogOut className="h-3.5 w-3.5" />
            Cerrar sesión
          </Button>
        </div>
      </aside>
      <main className="flex-1 p-4 sm:p-6">{children}</main>
    </div>
  );
}
