'use client';

import * as React from 'react';
import Link from 'next/link';
import { authApi } from '@/features/auth/api/auth.api';
import { extractErrorMessage } from '@/core/infrastructure/http/api-envelope';
import { Button } from '@/shared/ui/button';
import { Input, FieldLabel } from '@/shared/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';

export default function RecuperarClavePage() {
  const [correo, setCorreo] = React.useState('');
  const [token, setToken] = React.useState('');
  const [nuevaClave, setNuevaClave] = React.useState('');
  const [step, setStep] = React.useState<'solicitar' | 'restablecer' | 'listo'>('solicitar');
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const handleSolicitar = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await authApi.olvideClave(correo);
      setStep('restablecer');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRestablecer = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await authApi.restablecerClave({
        token_recuperacion: token,
        nueva_clave: nuevaClave,
      });
      setStep('listo');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F2EA] px-4 py-12">
      <div className="w-full max-w-md">
        <Card>
          <CardHeader>
            <CardTitle>Recuperar Contraseña</CardTitle>
          </CardHeader>
          <CardContent>
            {step === 'solicitar' ? (
              <form onSubmit={handleSolicitar} className="space-y-4">
                <div>
                  <FieldLabel htmlFor="correo">Correo registrado</FieldLabel>
                  <Input
                    id="correo"
                    type="email"
                    required
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value)}
                  />
                </div>
                {error ? <p className="text-xs text-[#9E3B33]">{error}</p> : null}
                <Button type="submit" className="w-full" loading={loading}>
                  Enviar código de recuperación
                </Button>
              </form>
            ) : step === 'restablecer' ? (
              <form onSubmit={handleRestablecer} className="space-y-4">
                <p className="text-xs text-[#5E554B]">
                  Ingresa el token enviado a tu correo y define tu nueva contraseña.
                </p>
                <div>
                  <FieldLabel htmlFor="token">Token de recuperación</FieldLabel>
                  <Input
                    id="token"
                    required
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="nueva">Nueva contraseña</FieldLabel>
                  <Input
                    id="nueva"
                    type="password"
                    required
                    minLength={8}
                    value={nuevaClave}
                    onChange={(e) => setNuevaClave(e.target.value)}
                  />
                </div>
                {error ? <p className="text-xs text-[#9E3B33]">{error}</p> : null}
                <Button type="submit" className="w-full" loading={loading}>
                  Restablecer contraseña
                </Button>
              </form>
            ) : (
              <div className="space-y-4 text-center">
                <p className="text-sm text-[#2B4C3F]">
                  Tu contraseña se restableció correctamente.
                </p>
                <Link href="/login">
                  <Button className="w-full">Volver a Iniciar Sesión</Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
