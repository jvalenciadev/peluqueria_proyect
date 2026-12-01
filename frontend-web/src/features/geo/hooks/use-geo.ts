'use client';

import { useQuery } from '@tanstack/react-query';
import { geoApi } from '../api/geo.api';

export function useEstablecimientosBuscar(params: {
  lat?: number;
  lng?: number;
  radio_km?: number;
  q?: string;
  ciudad_id?: string;
  limit?: number;
}) {
  return useQuery({
    queryKey: ['geo', 'buscar', params],
    queryFn: () => geoApi.buscarEstablecimientos(params),
  });
}

export function useEstablecimientoPublico(slug: string) {
  return useQuery({
    queryKey: ['geo', 'publico', slug],
    queryFn: () => geoApi.publicoPorSlug(slug),
    enabled: Boolean(slug),
  });
}

export function usePaises() {
  return useQuery({
    queryKey: ['geo', 'paises'],
    queryFn: () => geoApi.paises(),
  });
}
