import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { PrismaService } from '../prisma/prisma.service';

interface RequestWithTenant {
  headers: Record<string, string | string[] | undefined>;
  user?: { sub?: string; es_admin_global?: boolean; tipo?: string };
  negocioId?: string;
  rolCodigo?: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Se ejecuta inmediatamente después de JwtAuthGuard y antes de RolesGuard / PermisosGuard.
 * Valida el header X-Business-Id contra miembros_negocio y puebla req.negocioId y req.rolCodigo.
 */
@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) { }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<RequestWithTenant>();
    const rawHeader = req.headers['x-business-id'];
    const negocioId = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;

    if (!negocioId) {
      return true;
    }

    if (!UUID_REGEX.test(negocioId)) {
      throw new ForbiddenException('Header X-Business-Id inválido');
    }

    const userId = req.user?.sub;
    const esAdmin = req.user?.es_admin_global ?? false;
    const tipoUsuario = req.user?.tipo;

    if (!esAdmin && userId) {
      const miembro = await this.prisma.miembros_negocio.findFirst({
        where: {
          negocio_id: negocioId,
          usuario_id: userId,
          esta_activo: true,
        },
        include: { roles: true },
      });

      if (miembro) {
        req.rolCodigo = miembro.roles?.codigo ?? undefined;
      } else if (tipoUsuario === 'CLIENTE') {
        // Los clientes no pertenecen a miembros_negocio; operan con rol CLIENTE
        // y RolesGuard bloqueará rutas exclusivas de staff.
        req.rolCodigo = 'CLIENTE';
      } else {
        throw new ForbiddenException('No eres miembro activo de este negocio');
      }
    }

    req.negocioId = negocioId;
    return true;
  }
}
