import { registerAs } from '@nestjs/config';

export interface SentryConfig {
  dsn: string;
  environment: string;
  release: string;
}

export default registerAs(
  'sentry',
  (): SentryConfig => ({
    dsn: process.env.SENTRY_DSN ?? '',
    environment: process.env.NODE_ENV ?? 'development',
    release: process.env.APP_RELEASE ?? '1.0.0',
  }),
);
