import { httpClient } from '@/core/infrastructure/http/axios-client';
import { API_ENDPOINTS } from '@/core/infrastructure/http/endpoints';
import type { TokenPair, UserProfile } from '@/core/domain/auth.types';
import type { LoginFormValues, RegistroClienteFormValues } from '../schemas/auth.schema';

export const authApi = {
  login(body: LoginFormValues) {
    return httpClient.post<TokenPair>(API_ENDPOINTS.auth.login, body, {
      skipTenant: true,
    });
  },

  registroCliente(body: RegistroClienteFormValues) {
    return httpClient.post<{ id: string; correo: string }>(
      API_ENDPOINTS.auth.registroCliente,
      {
        ...body,
        telefono: body.telefono || undefined,
      },
      { skipTenant: true },
    );
  },

  olvideClave(correo: string) {
    return httpClient.post<{ mensaje: string }>(
      API_ENDPOINTS.auth.olvideClave,
      { correo },
      { skipTenant: true },
    );
  },

  restablecerClave(body: { token_recuperacion: string; nueva_clave: string }) {
    return httpClient.post<{ mensaje: string }>(
      API_ENDPOINTS.auth.restablecerClave,
      body,
      { skipTenant: true },
    );
  },

  obtenerPerfil() {
    return httpClient.get<UserProfile>(API_ENDPOINTS.usuarios.perfil, {
      skipTenant: true,
    });
  },

  actualizarPerfil(body: { nombre_completo?: string; telefono?: string }) {
    return httpClient.put<UserProfile>(API_ENDPOINTS.usuarios.perfil, body, {
      skipTenant: true,
    });
  },

  cambiarClave(body: { clave_actual: string; clave_nueva: string }) {
    return httpClient.put<void>(API_ENDPOINTS.usuarios.cambiarClave, body, {
      skipTenant: true,
    });
  },
};
