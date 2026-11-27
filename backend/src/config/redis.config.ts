import { registerAs } from '@nestjs/config';

export interface RedisConfig {
  url: string;
  ttlSesion: number;
  ttlCatalogo: number;
  ttlPermisos: number;
  ttlColaPosicion: number;
}

export default registerAs(
  'redis',
  (): RedisConfig => ({
    url: process.env.REDIS_URL ?? 'redis://localhost:6389',
    ttlSesion: Number(process.env.REDIS_TTL_SESION ?? 604800),
    ttlCatalogo: Number(process.env.REDIS_TTL_CATALOGO ?? 3600),
    ttlPermisos: Number(process.env.REDIS_TTL_PERMISOS ?? 300),
    ttlColaPosicion: Number(process.env.REDIS_TTL_COLA_POSICION ?? 30),
  }),
);
