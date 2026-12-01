'use client';

import { io, type Socket } from 'socket.io-client';
import type { QueryClient } from '@tanstack/react-query';

export interface WsServerEvent {
  canal: string;
  establecimiento_id?: string;
  ticket_id?: string;
  tipo?: string;
  [key: string]: unknown;
}

const WS_BASE_URL =
  process.env.NEXT_PUBLIC_WS_URL ?? 'http://localhost:3000';

let socketInstance: Socket | null = null;
let currentEstId: string | null = null;

export function connectAtelierSocket(params: {
  token: string;
  establecimientoId?: string | null;
  queryClient: QueryClient;
  onEvent?: (event: WsServerEvent) => void;
}): () => void {
  const { token, establecimientoId, queryClient, onEvent } = params;

  if (
    socketInstance &&
    socketInstance.connected &&
    currentEstId === (establecimientoId ?? null)
  ) {
    const listener = (evt: WsServerEvent) => {
      onEvent?.(evt);
    };
    socketInstance.on('evento', listener);
    return () => {
      socketInstance?.off('evento', listener);
    };
  }

  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }

  currentEstId = establecimientoId ?? null;

  socketInstance = io(`${WS_BASE_URL}/ws`, {
    auth: { token },
    query: establecimientoId ? { establecimiento_id: establecimientoId } : undefined,
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 10,
    reconnectionDelay: 1500,
  });

  const handleEvent = (evt: WsServerEvent) => {
    if (evt.canal?.startsWith('cola:')) {
      void queryClient.invalidateQueries({ queryKey: ['colas'] });
      void queryClient.invalidateQueries({ queryKey: ['pantalla-turnos'] });
      void queryClient.invalidateQueries({ queryKey: ['ticket-posicion'] });
    } else if (evt.canal?.startsWith('citas:')) {
      void queryClient.invalidateQueries({ queryKey: ['citas'] });
    } else {
      void queryClient.invalidateQueries({ queryKey: ['notificaciones'] });
    }
    onEvent?.(evt);
  };

  socketInstance.on('evento', handleEvent);

  return () => {
    socketInstance?.off('evento', handleEvent);
  };
}

export function disconnectAtelierSocket(): void {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
    currentEstId = null;
  }
}
