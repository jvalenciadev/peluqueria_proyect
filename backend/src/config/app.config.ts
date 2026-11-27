import { registerAs } from '@nestjs/config';

export interface AppConfig {
  nodeEnv: string;
  port: number;
  apiVersion: string;
  allowedOrigins: string[];
  tz: string;
  locale: string;
  currency: string;
}

export default registerAs('app', (): AppConfig => {
  const originsRaw = process.env.ALLOWED_ORIGINS ?? '';
  return {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    port: Number(process.env.PORT ?? 3000),
    apiVersion: process.env.API_VERSION ?? 'v1',
    allowedOrigins: originsRaw
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
    tz: process.env.TZ ?? 'America/La_Paz',
    locale: process.env.LOCALE ?? 'es-BO',
    currency: process.env.CURRENCY ?? 'BOB',
  };
});
