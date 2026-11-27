import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

interface ErrorResponse {
  exito: false;
  codigo: number;
  error_tipo: string;
  mensaje: string;
  detalles: string[];
  meta: {
    servidor_tiempo: string;
    version_api: string;
  };
}

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: HttpException, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const status = exception.getStatus();
    const raw = exception.getResponse();

    let mensaje = exception.message;
    const detalles: string[] = [];

    if (typeof raw === 'object' && raw !== null) {
      const r = raw as Record<string, unknown>;
      if (typeof r['message'] === 'string') {
        mensaje = r['message'];
      } else if (Array.isArray(r['message'])) {
        const msgs = r['message'] as string[];
        mensaje = msgs[0] ?? exception.message;
        detalles.push(...msgs.slice(1));
      }
    }

    const body: ErrorResponse = {
      exito: false,
      codigo: status,
      error_tipo: HttpStatus[status] ?? 'HTTP_ERROR',
      mensaje,
      detalles,
      meta: {
        servidor_tiempo: new Date().toISOString(),
        version_api: process.env.API_VERSION ?? 'v1',
      },
    };

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(`${status} ${mensaje}`, exception.stack);
    }

    res.status(status).json(body);
  }
}
