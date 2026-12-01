'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  decodeJwtClaims,
  type JwtUserClaims,
  type TenantWorkspace,
  type TokenPair,
  type UserProfile,
} from '@/core/domain/auth.types';

interface SessionState {
  tokenAcceso: string | null;
  tokenRefresco: string | null;
  claims: JwtUserClaims | null;
  profile: UserProfile | null;
  activeNegocioId: string | null;
  activeEstablecimientoId: string | null;
  workspace: TenantWorkspace | null;
  hydrated: boolean;

  setTokens: (tokens: TokenPair) => void;
  setProfile: (profile: UserProfile | null) => void;
  setWorkspace: (workspace: TenantWorkspace | null) => void;
  setActiveEstablecimientoId: (establecimientoId: string | null) => void;
  setActiveNegocioId: (negocioId: string | null) => void;
  clearSession: () => void;
  setHydrated: (hydrated: boolean) => void;
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      tokenAcceso: null,
      tokenRefresco: null,
      claims: null,
      profile: null,
      activeNegocioId: null,
      activeEstablecimientoId: null,
      workspace: null,
      hydrated: false,

      setTokens: (tokens) =>
        set({
          tokenAcceso: tokens.token_acceso,
          tokenRefresco: tokens.token_refresco,
          claims: decodeJwtClaims(tokens.token_acceso),
        }),

      setProfile: (profile) => set({ profile }),

      setWorkspace: (workspace) =>
        set({
          workspace,
          activeNegocioId: workspace?.negocio_id ?? null,
          activeEstablecimientoId: workspace?.establecimiento_id ?? null,
        }),

      setActiveNegocioId: (negocioId) =>
        set((state) => ({
          activeNegocioId: negocioId,
          workspace: negocioId
            ? {
                negocio_id: negocioId,
                negocio_nombre: state.workspace?.negocio_nombre ?? 'Negocio activo',
                establecimiento_id: state.activeEstablecimientoId ?? undefined,
              }
            : null,
        })),

      setActiveEstablecimientoId: (establecimientoId) =>
        set((state) => ({
          activeEstablecimientoId: establecimientoId,
          workspace: state.workspace
            ? { ...state.workspace, establecimiento_id: establecimientoId ?? undefined }
            : null,
        })),

      clearSession: () =>
        set({
          tokenAcceso: null,
          tokenRefresco: null,
          claims: null,
          profile: null,
          activeNegocioId: null,
          activeEstablecimientoId: null,
          workspace: null,
        }),

      setHydrated: (hydrated) => set({ hydrated }),
    }),
    {
      name: 'atelier-barber-session',
      partialize: (state) => ({
        tokenAcceso: state.tokenAcceso,
        tokenRefresco: state.tokenRefresco,
        claims: state.claims,
        profile: state.profile,
        activeNegocioId: state.activeNegocioId,
        activeEstablecimientoId: state.activeEstablecimientoId,
        workspace: state.workspace,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
