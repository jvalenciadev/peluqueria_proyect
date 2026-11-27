import {
  Injectable,
  NestMiddleware,
  Logger,
} from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { PrismaService } from '../prisma/prisma.service';

interface IdempotencyRecord {
  codigo_estado: number;
  respuesta_json: unknown;
}

@Injectable()
export class IdempotencyMiddleware implements NestMiddleware {
  private readonly logger = new Logger(IdempotencyMiddleware.name);

  constructor(private readonly prisma: PrismaService) {}

  async use(req: Request, res: Response, next: NextFunction): Promise<void> {
    const key = req.headers['idempotency-key'] as string | undefined;

    if (!key) {
      next();
      return;
    }

    // Buscar registro existente no expirado
    const existing = await this.prisma.claves_idempotencia.findFirst({
      where: {
        clave_idempotencia: key,
        ruta_endpoint: req.path,
        expira_en: { gt: new Date() },
      },
    });

    if (existing) {
      this.logger.log(`Idempotency HIT: ${key}`);
      const record = existing as unknown as IdempotencyRecord;
      res.status(record.codigo_estado).json(record.respuesta_json);
      return;
    }

    // Interceptar la respuesta para guardar el resultado
    const originalJson = res.json.bind(res) as (body: unknown) => Response;
    res.json = (body: unknown): Response => {
      void this.saveIdempotencyRecord(key, req.path, res.statusCode, body);
      return originalJson(body);
    };

    next();
  }

  private async saveIdempotencyRecord(
    key: string,
    ruta: string,
    statusCode: number,
    body: unknown,
  ): Promise<void> {
    try {
      const expira = new Date();
      expira.setHours(expira.getHours() + 24); // TTL 24h

      await this.prisma.claves_idempotencia.upsert({
        where: {
          clave_idempotencia_ruta_endpoint: {
            clave_idempotencia: key,
            ruta_endpoint: ruta,
          },
        },
        create: {
          clave_idempotencia: key,
          ruta_endpoint: ruta,
          codigo_estado: statusCode,
          respuesta_json: body as object,
          expira_en: expira,
        },
        update: {
          codigo_estado: statusCode,
          respuesta_json: body as object,
          expira_en: expira,
        },
      });
    } catch (err) {
      this.logger.warn(`No se pudo guardar idempotency key ${key}: ${String(err)}`);
    }
  }
}
