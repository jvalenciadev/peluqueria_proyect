import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { rlsStorage, RlsContext } from '../prisma/rls.context';

interface RequestWithUser {
  user?: {
    sub?: string;
    es_admin_global?: boolean;
  };
  negocioId?: string;
}

@Injectable()
export class RlsInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<RequestWithUser>();

    const rlsCtx: RlsContext = {
      usuarioId: req.user?.sub ?? null,
      negocioId: req.negocioId ?? null,
      esAdminGlobal: req.user?.es_admin_global ?? false,
    };

    return new Observable((subscriber) => {
      rlsStorage.run(rlsCtx, () => {
        next
          .handle()
          .subscribe({
            next: (val) => subscriber.next(val),
            error: (err) => subscriber.error(err),
            complete: () => subscriber.complete(),
          });
      });
    });
  }
}
