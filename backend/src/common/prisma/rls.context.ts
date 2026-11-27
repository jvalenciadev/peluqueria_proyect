import { AsyncLocalStorage } from 'async_hooks';

export interface RlsContext {
  usuarioId: string | null;
  negocioId: string | null;
  esAdminGlobal: boolean;
}

export const rlsStorage = new AsyncLocalStorage<RlsContext>();
