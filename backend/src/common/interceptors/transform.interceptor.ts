import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

interface ApiResponse<T> {
  exito: boolean;
  codigo: number;
  datos: T;
  meta: {
    servidor_tiempo: string;
    version_api: string;
  };
}

@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, ApiResponse<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiResponse<T>> {
    const { statusCode } =
      context.switchToHttp().getResponse<{ statusCode: number }>();

    return next.handle().pipe(
      map((datos) => ({
        exito: true,
        codigo: statusCode,
        datos,
        meta: {
          servidor_tiempo: new Date().toISOString(),
          version_api: process.env.API_VERSION ?? 'v1',
        },
      })),
    );
  }
}
