import axios, {
  AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios';
import type { HttpClientPort, HttpRequestOptions } from '@/core/ports/http-client.port';
import type { TokenPair } from '@/core/domain/auth.types';
import {
  ApiError,
  type ApiEnvelope,
  type ApiErrorPayload,
} from './api-envelope';
import { API_ENDPOINTS } from './endpoints';
import { useSessionStore } from '../state/session-store';

const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

const PUBLIC_OR_GLOBAL_PREFIXES = [
  '/auth/',
  '/geo/',
  '/establecimientos/buscar',
  '/establecimientos/cercanos',
  '/establecimientos/publico/',
  '/suscripciones/planes',
  '/superadmin/',
  '/infra/',
  '/clientes/me',
  '/clientes/historial-atenciones',
  '/fidelidad/reembolsos',
];

const IDEMPOTENT_POST_PATTERNS = [
  /^\/colas\/tickets$/,
  /^\/caja\/apertura$/,
  /^\/ventas\/ordenes$/,
  /^\/ventas\/ordenes\/[^/]+\/pagos$/,
  /^\/citas$/,
];

function shouldAttachTenantHeader(url: string, skipTenant?: boolean): boolean {
  if (skipTenant) return false;
  return !PUBLIC_OR_GLOBAL_PREFIXES.some((prefix) => url.startsWith(prefix));
}

function shouldAttachIdempotencyKey(method: string | undefined, url: string): boolean {
  if (method?.toUpperCase() !== 'POST') return false;
  return IDEMPOTENT_POST_PATTERNS.some((pattern) => pattern.test(url));
}

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
  _skipTenant?: boolean;
  _idempotencyKey?: string;
}

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 20_000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'Accept-Language': 'es-BO',
  },
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  const { tokenRefresco, setTokens, clearSession } = useSessionStore.getState();
  if (!tokenRefresco) {
    clearSession();
    return null;
  }

  refreshPromise = axios
    .post<ApiEnvelope<TokenPair>>(
      `${BASE_URL}${API_ENDPOINTS.auth.refrescarToken}`,
      { token_refresco: tokenRefresco },
      { headers: { 'Content-Type': 'application/json' } },
    )
    .then((res) => {
      const pair = res.data?.datos;
      if (!pair?.token_acceso) {
        clearSession();
        return null;
      }
      setTokens(pair);
      return pair.token_acceso;
    })
    .catch(() => {
      clearSession();
      return null;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

axiosInstance.interceptors.request.use((config: RetryableConfig) => {
  if (typeof window !== 'undefined') {
    const { tokenAcceso, activeNegocioId } = useSessionStore.getState();
    const url = config.url ?? '';

    if (tokenAcceso && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${tokenAcceso}`;
    }

    if (
      activeNegocioId &&
      shouldAttachTenantHeader(url, config._skipTenant) &&
      !config.headers['X-Business-Id']
    ) {
      config.headers['X-Business-Id'] = activeNegocioId;
    }

    if (config._idempotencyKey) {
      config.headers['Idempotency-Key'] = config._idempotencyKey;
    } else if (
      shouldAttachIdempotencyKey(config.method, url) &&
      !config.headers['Idempotency-Key']
    ) {
      config.headers['Idempotency-Key'] = generateUuid();
    }
  }
  return config;
});

function toApiError(error: AxiosError<ApiErrorPayload>): ApiError {
  const status = error.response?.status ?? 0;
  const payload = error.response?.data;
  const rawMessage = payload?.mensaje ?? payload?.message;
  const message = Array.isArray(rawMessage)
    ? rawMessage.join(', ')
    : (rawMessage ?? error.message ?? 'Error de red');
  return new ApiError(
    status,
    message,
    payload?.error_tipo ?? 'HTTP_ERROR',
    payload?.detalles ?? [],
  );
}

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorPayload>) => {
    const originalConfig = error.config as RetryableConfig | undefined;
    const status = error.response?.status;

    if (
      status === 401 &&
      originalConfig &&
      !originalConfig._retry &&
      !originalConfig.url?.includes('/auth/login') &&
      !originalConfig.url?.includes('/auth/refrescar-token') &&
      typeof window !== 'undefined'
    ) {
      originalConfig._retry = true;
      const nextToken = await refreshAccessTokenSingleFlight();
      if (nextToken) {
        originalConfig.headers.Authorization = `Bearer ${nextToken}`;
        return axiosInstance(originalConfig);
      }
    }

    return Promise.reject(toApiError(error));
  },
);

function unwrapEnvelope<T>(payload: ApiEnvelope<T> | T): T {
  if (
    payload &&
    typeof payload === 'object' &&
    'exito' in payload &&
    'datos' in payload
  ) {
    return (payload as ApiEnvelope<T>).datos;
  }
  return payload as T;
}

function buildAxiosConfig(options?: HttpRequestOptions): Partial<RetryableConfig> {
  return {
    params: options?.params,
    headers: options?.headers as RetryableConfig['headers'],
    _skipTenant: options?.skipTenant,
    _idempotencyKey: options?.idempotencyKey,
  };
}

export const httpClient: HttpClientPort = {
  async get<T>(url: string, options?: HttpRequestOptions): Promise<T> {
    const res = await axiosInstance.get<ApiEnvelope<T> | T>(
      url,
      buildAxiosConfig(options),
    );
    return unwrapEnvelope<T>(res.data);
  },

  async post<T>(
    url: string,
    body?: unknown,
    options?: HttpRequestOptions,
  ): Promise<T> {
    const res = await axiosInstance.post<ApiEnvelope<T> | T>(
      url,
      body,
      buildAxiosConfig(options),
    );
    return unwrapEnvelope<T>(res.data);
  },

  async put<T>(
    url: string,
    body?: unknown,
    options?: HttpRequestOptions,
  ): Promise<T> {
    const res = await axiosInstance.put<ApiEnvelope<T> | T>(
      url,
      body,
      buildAxiosConfig(options),
    );
    return unwrapEnvelope<T>(res.data);
  },

  async patch<T>(
    url: string,
    body?: unknown,
    options?: HttpRequestOptions,
  ): Promise<T> {
    const res = await axiosInstance.patch<ApiEnvelope<T> | T>(
      url,
      body,
      buildAxiosConfig(options),
    );
    return unwrapEnvelope<T>(res.data);
  },

  async delete<T>(
    url: string,
    options?: HttpRequestOptions & { data?: unknown },
  ): Promise<T> {
    const res = await axiosInstance.delete<ApiEnvelope<T> | T>(url, {
      ...buildAxiosConfig(options),
      data: options?.data,
    });
    return unwrapEnvelope<T>(res.data);
  },
};
