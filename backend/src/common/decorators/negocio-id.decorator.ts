import {
  BadRequestException,
  createParamDecorator,
  ExecutionContext,
} from '@nestjs/common';

/**
 * Extrae `req.negocioId` inyectado por TenantInterceptor (desde header X-Business-Id).
 * Lanza 400 si la ruta requiere contexto de negocio y el header no fue enviado.
 */
export const NegocioId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const req = ctx.switchToHttp().getRequest<{ negocioId?: string }>();
    if (!req.negocioId) {
      throw new BadRequestException(
        'Header X-Business-Id requerido para esta operación',
      );
    }
    return req.negocioId;
  },
);
