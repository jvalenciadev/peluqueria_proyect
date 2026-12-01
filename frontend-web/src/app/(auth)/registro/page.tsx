'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import {
  registroClienteSchema,
  type RegistroClienteFormValues,
} from '@/features/auth/schemas/auth.schema';
import { useRegistroClienteMutation } from '@/features/auth/hooks/use-auth';
import { extractErrorMessage } from '@/core/infrastructure/http/api-envelope';
import { Button } from '@/shared/ui/button';
import { Input, FieldLabel } from '@/shared/ui/input';

export default function RegistroPage() {
  const router = useRouter();
  const mutation = useRegistroClienteMutation();

  const form = useForm<RegistroClienteFormValues>({
    resolver: zodResolver(registroClienteSchema),
    defaultValues: { nombre_completo: '', correo: '', telefono: '', clave: '' },
  });

  const onSubmit = async (values: RegistroClienteFormValues) => {
    await mutation.mutateAsync(values);
    router.push('/login');
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      <div className="relative hidden overflow-hidden bg-[#12100E] text-[#F5F0E8] lg:col-span-6 lg:flex lg:flex-col lg:justify-between lg:p-12">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/apothecary-shelf.jpg"
          alt="Cuidado masculino Maison Barbe"
          className="absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#12100E] via-[#12100E]/45 to-[#12100E]/60" />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="font-display text-2xl font-semibold tracking-tight">
            Maison Barbe
          </Link>
          <span className="text-[11px] uppercase tracking-[0.25em] text-[#D3A86A]">
            Membresía Gratuita
          </span>
        </div>

        <div className="relative z-10 max-w-md space-y-3">
          <h2 className="font-display text-4xl font-medium leading-tight">
            Cada 15 cortes, tu próxima visita va por cuenta de la casa.
          </h2>
          <p className="text-sm text-[#F5F0E8]/75">
            Tu cuenta global funciona en todas las barberías del ecosistema.
          </p>
        </div>
      </div>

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

        <div className="mx-auto w-full max-w-sm space-y-6 py-10">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#B08752]">
              Cliente Global
            </p>
            <h1 className="font-display mt-2 text-4xl font-medium text-[#161412]">
              Crear Cuenta
            </h1>
          </div>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <FieldLabel htmlFor="nombre_completo">Nombre completo</FieldLabel>
              <Input id="nombre_completo" {...form.register('nombre_completo')} />
            </div>
            <div>
              <FieldLabel htmlFor="correo">Correo electrónico</FieldLabel>
              <Input id="correo" type="email" {...form.register('correo')} />
            </div>
            <div>
              <FieldLabel htmlFor="telefono" hint="Opcional">
                WhatsApp / Teléfono
              </FieldLabel>
              <Input id="telefono" placeholder="+59170123456" {...form.register('telefono')} />
            </div>
            <div>
              <FieldLabel htmlFor="clave">Contraseña</FieldLabel>
              <Input id="clave" type="password" {...form.register('clave')} />
            </div>

            {mutation.isError ? (
              <p className="rounded-md bg-[#9B362E]/10 px-3 py-2 text-xs text-[#9B362E]">
                {extractErrorMessage(mutation.error)}
              </p>
            ) : null}

            <Button type="submit" size="lg" className="w-full" loading={mutation.isPending}>
              Registrarme
            </Button>
          </form>

          <p className="text-center text-xs text-[#686056]">
            ¿Ya tienes cuenta?{' '}
            <Link href="/login" className="font-medium text-[#161412] underline">
              Iniciar sesión
            </Link>
          </p>
        </div>

        <div className="text-[11px] text-[#686056]">
          © {new Date().getFullYear()} Maison Barbe
        </div>
      </div>
    </div>
  );
}
