import {
  CallHandler,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Observable } from 'rxjs';

interface RequestWithTenant {
  headers: Record<string, string | undefined>;
  user?: { sub?: string; es_admin_global?: boolean };
  negocioId?: string;
  rolCodigo?: string;
}

@Injectable()
export class TenantInterceptor implements NestInterceptor {
  constructor(private readonly prisma: PrismaService) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const req = context.switchToHttp().getRequest<RequestWithTenant>();
    const negocioId = req.headers['x-business-id'];

    // Sin header → no contexto de negocio (rutas de superadmin o públicas)
    if (!negocioId) {
      return next.handle();
    }

    const userId = req.user?.sub;
    const esAdmin = req.user?.es_admin_global ?? false;

    // Superadmin tiene acceso a todos los negocios sin ser miembro
    if (!esAdmin && userId) {
      const miembro = await this.prisma.miembros_negocio.findFirst({
        where: {
          negocio_id: negocioId,
          usuario_id: userId,
          esta_activo: true,
        },
        include: { roles: true },
      });

      if (!miembro) {
        throw new ForbiddenException('No eres miembro activo de este negocio');
      }

      req.rolCodigo = miembro.roles?.codigo ?? undefined;
    }

    req.negocioId = negocioId;
    return next.handle();
  }
}
