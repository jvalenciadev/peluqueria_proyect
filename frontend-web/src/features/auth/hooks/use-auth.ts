'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSessionStore } from '@/core/infrastructure/state/session-store';
import { authApi } from '../api/auth.api';

export function usePerfilUsuario() {
  const tokenAcceso = useSessionStore((s) => s.tokenAcceso);
  return useQuery({
    queryKey: ['auth', 'perfil'],
    queryFn: () => authApi.obtenerPerfil(),
    enabled: Boolean(tokenAcceso),
  });
}

export function useLoginMutation() {
  const queryClient = useQueryClient();
  const { setTokens, setProfile } = useSessionStore();

  return useMutation({
    mutationFn: authApi.login,
    onSuccess: async (tokens) => {
      setTokens(tokens);
      try {
        const profile = await authApi.obtenerPerfil();
        setProfile(profile);
      } catch {
        // Perfil se cargará al navegar
      }
      void queryClient.invalidateQueries({ queryKey: ['auth'] });
    },
  });
}

export function useRegistroClienteMutation() {
  return useMutation({
    mutationFn: authApi.registroCliente,
  });
}
