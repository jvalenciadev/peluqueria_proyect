import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

interface RequestMeta {
  method: string;
  url: string;
  user?: { sub?: string };
  negocioId?: string;
}

interface ResponseMeta {
  statusCode: number;
}

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<RequestMeta>();
    const res = context.switchToHttp().getResponse<ResponseMeta>();
    const { method, url } = req;
    const inicio = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          this.logger.log(
            `${method} ${url} → ${res.statusCode} [${Date.now() - inicio}ms] ` +
              `uid=${req.user?.sub ?? 'anon'} negocio=${req.negocioId ?? '-'}`,
          );
        },
        error: (err: { status?: number }) => {
          this.logger.warn(
            `${method} ${url} → ${err.status ?? 500} [${Date.now() - inicio}ms] ` +
              `uid=${req.user?.sub ?? 'anon'} negocio=${req.negocioId ?? '-'}`,
          );
        },
      }),
    );
  }
}
