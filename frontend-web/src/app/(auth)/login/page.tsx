'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { loginSchema, type LoginFormValues } from '@/features/auth/schemas/auth.schema';
import { useLoginMutation } from '@/features/auth/hooks/use-auth';
import { useSessionStore } from '@/core/infrastructure/state/session-store';
import { extractErrorMessage } from '@/core/infrastructure/http/api-envelope';
import { Button } from '@/shared/ui/button';
import { Input, FieldLabel } from '@/shared/ui/input';

const DEMO_USERS = [
  {
    label: 'Dueño Royal Cut',
    correo: 'dueno1@negocio.pe',
    clave: 'Dueno2024!',
    negocioId: 'a0000000-0000-0000-0000-000000000001',
    estId: 'b0000000-0000-0000-0000-000000000001',
    redirect: '/dashboard',
  },
  {
    label: 'Cajero',
    correo: 'cajero1@negocio.pe',
    clave: 'Dueno2024!',
    negocioId: 'a0000000-0000-0000-0000-000000000001',
    estId: 'b0000000-0000-0000-0000-000000000001',
    redirect: '/dashboard/caja',
  },
  {
    label: 'Barbero',
    correo: 'barbero1@negocio.pe',
    clave: 'Dueno2024!',
    negocioId: 'a0000000-0000-0000-0000-000000000001',
    estId: 'b0000000-0000-0000-0000-000000000001',
    redirect: '/dashboard/colas',
  },
  {
    label: 'Cliente',
    correo: 'cliente1@correo.pe',
    clave: 'Cliente2024!',
    redirect: '/mi-cuenta',
  },
  {
    label: 'SuperAdmin',
    correo: 'superadmin@peluquerias.bo',
    clave: 'SuperAdmin2024!',
    redirect: '/superadmin',
  },
];

export default function LoginPage() {
  const router = useRouter();
  const loginMutation = useLoginMutation();
  const setWorkspace = useSessionStore((s) => s.setWorkspace);
  const [suggestedRedirect, setSuggestedRedirect] = React.useState<string | null>(null);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { correo: '', clave: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    const tokens = await loginMutation.mutateAsync(values);
    const claims = useSessionStore.getState().claims;
    if (suggestedRedirect) {
      router.push(suggestedRedirect);
      return;
    }
    if (claims?.es_admin_global) {
      router.push('/superadmin');
    } else if (tokens.token_acceso) {
      router.push(values.correo.includes('@negocio.pe') ? '/dashboard' : '/mi-cuenta');
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Mitad Izquierda: Fotografía Editorial a Pantalla Completa */}
      <div className="relative hidden overflow-hidden bg-[#12100E] text-[#F5F0E8] lg:col-span-6 lg:flex lg:flex-col lg:justify-between lg:p-12">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/craft-ritual.jpg"
          alt="Maestro barbero en Maison Barbe"
          className="absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#12100E] via-[#12100E]/45 to-[#12100E]/60" />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="font-display text-2xl font-semibold tracking-tight">
            Maison Barbe
          </Link>
          <span className="text-[11px] uppercase tracking-[0.25em] text-[#D3A86A]">
            Estudios &amp; Barberías
          </span>
        </div>

        <div className="relative z-10 max-w-md space-y-4">
          <p className="font-display text-4xl font-medium leading-tight">
            &ldquo;Un buen corte comienza antes de sentarse en el sillón.&rdquo;
          </p>
          <p className="text-sm text-[#F5F0E8]/75">
            Gestiona tu cola en vivo, caja POS, inventario y fidelidad de clientes desde un mismo estudio digital.
          </p>
        </div>
      </div>

      {/* Mitad Derecha: Formulario Limpio */}
      <div className="flex flex-col justify-between bg-[#F7F4EE] px-6 py-10 sm:px-12 lg:col-span-6 lg:px-20">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-[#686056] hover:text-[#161412]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver al escaparate
          </Link>
        </div>

        <div className="mx-auto w-full max-w-sm space-y-8 py-10">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#B08752]">
              Acceso a Plataforma
            </p>
            <h1 className="font-display mt-2 text-4xl font-medium text-[#161412]">
              Iniciar Sesión
            </h1>
            <p className="mt-1.5 text-sm text-[#686056]">
              Ingresa con tu cuenta de cliente, barbero o administrador.
            </p>
          </div>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <FieldLabel htmlFor="correo">Correo electrónico</FieldLabel>
              <Input
                id="correo"
                type="email"
                placeholder="tu@correo.com"
                {...form.register('correo')}
              />
              {form.formState.errors.correo ? (
                <p className="mt-1 text-xs text-[#9B362E]">
                  {form.formState.errors.correo.message}
                </p>
              ) : null}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="clave" className="text-xs font-medium text-[#686056]">
                  Contraseña
                </label>
                <Link
                  href="/recuperar-clave"
                  className="text-xs text-[#B08752] hover:underline"
                >
                  ¿Olvidaste tu clave?
                </Link>
              </div>
              <Input
                id="clave"
                type="password"
                placeholder="••••••••"
                {...form.register('clave')}
              />
              {form.formState.errors.clave ? (
                <p className="mt-1 text-xs text-[#9B362E]">
                  {form.formState.errors.clave.message}
                </p>
              ) : null}
            </div>

            {loginMutation.isError ? (
              <p className="rounded-md bg-[#9B362E]/10 px-3 py-2 text-xs text-[#9B362E]">
                {extractErrorMessage(loginMutation.error)}
              </p>
            ) : null}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              loading={loginMutation.isPending}
            >
              Entrar al Estudio
            </Button>
          </form>

          <p className="text-center text-xs text-[#686056]">
            ¿Eres cliente nuevo?{' '}
            <Link href="/registro" className="font-medium text-[#161412] underline">
              Crear cuenta gratis
            </Link>
          </p>

          <div className="border-t border-[#E4DDD0] pt-5">
            <p className="mb-2.5 text-[11px] font-medium uppercase tracking-wider text-[#686056]">
              Cuentas de prueba (Seeds)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_USERS.map((u) => (
                <button
                  key={u.correo}
                  type="button"
                  onClick={() => {
                    form.setValue('correo', u.correo);
                    form.setValue('clave', u.clave);
                    setSuggestedRedirect(u.redirect);
                    if (u.negocioId) {
                      setWorkspace({
                        negocio_id: u.negocioId,
                        negocio_nombre: 'Barbería Royal Cut',
                        establecimiento_id: u.estId,
                        establecimiento_nombre: 'Sucursal Central',
                      });
                    }
                  }}
                  className="cursor-pointer rounded-full border border-[#DDD5C7] bg-[#FFFFFF] px-3 py-1 text-[11px] font-medium text-[#161412] transition-colors hover:border-[#B08752] hover:bg-[#EFEAE0]"
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="text-[11px] text-[#686056]">
          © {new Date().getFullYear()} Maison Barbe · Plataforma Multi-Tenant
        </div>
      </div>
    </div>
  );
}
