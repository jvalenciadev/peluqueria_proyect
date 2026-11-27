import { registerAs } from '@nestjs/config';

export interface DatabaseConfig {
  url: string;
  directUrl: string;
  poolMin: number;
  poolMax: number;
  logLevel: string;
}

export default registerAs(
  'database',
  (): DatabaseConfig => ({
    url: process.env.DATABASE_URL ?? '',
    directUrl: process.env.DATABASE_DIRECT_URL ?? '',
    poolMin: Number(process.env.DATABASE_POOL_MIN ?? 2),
    poolMax: Number(process.env.DATABASE_POOL_MAX ?? 10),
    logLevel: process.env.DATABASE_LOG_LEVEL ?? 'warn',
  }),
);
