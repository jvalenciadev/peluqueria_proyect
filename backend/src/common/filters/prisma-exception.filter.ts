import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Response } from 'express';

const PRISMA_CODE_MAP: Record<string, { status: number; mensaje: string }> = {
  P2002: { status: HttpStatus.CONFLICT, mensaje: 'El registro ya existe (valor duplicado)' },
  P2025: { status: HttpStatus.NOT_FOUND, mensaje: 'Registro no encontrado' },
  P2003: { status: HttpStatus.CONFLICT, mensaje: 'Violación de clave foránea' },
  P2014: { status: HttpStatus.CONFLICT, mensaje: 'Violación de relación requerida' },
  P2016: { status: HttpStatus.BAD_REQUEST, mensaje: 'Error en interpretación de query' },
  P2021: { status: HttpStatus.BAD_REQUEST, mensaje: 'La tabla no existe en la base de datos' },
};

@Catch(Prisma.PrismaClientKnownRequestError, Prisma.PrismaClientUnknownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(
    exception:
      | Prisma.PrismaClientKnownRequestError
      | Prisma.PrismaClientUnknownRequestError,
    host: ArgumentsHost,
  ): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let mensaje = 'Error interno de base de datos';
    let errorTipo = 'DATABASE_ERROR';

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      const mapped = PRISMA_CODE_MAP[exception.code];
      if (mapped) {
        status = mapped.status;
        mensaje = mapped.mensaje;
        errorTipo = `PRISMA_${exception.code}`;
      }
      this.logger.warn(`Prisma ${exception.code}: ${exception.message}`);
    } else {
      this.logger.error('PrismaClientUnknownRequestError', exception.message);
    }

    res.status(status).json({
      exito: false,
      codigo: status,
      error_tipo: errorTipo,
      mensaje,
      detalles: [],
      meta: {
        servidor_tiempo: new Date().toISOString(),
        version_api: process.env.API_VERSION ?? 'v1',
      },
    });
  }
}
