export interface HttpRequestOptions {
  params?: Record<string, string | number | boolean | undefined | null>;
  headers?: Record<string, string>;
  skipTenant?: boolean;
  idempotencyKey?: string;
}

export interface HttpClientPort {
  get<T>(url: string, options?: HttpRequestOptions): Promise<T>;
  post<T>(url: string, body?: unknown, options?: HttpRequestOptions): Promise<T>;
  put<T>(url: string, body?: unknown, options?: HttpRequestOptions): Promise<T>;
  patch<T>(url: string, body?: unknown, options?: HttpRequestOptions): Promise<T>;
  delete<T>(url: string, options?: HttpRequestOptions & { data?: unknown }): Promise<T>;
}
