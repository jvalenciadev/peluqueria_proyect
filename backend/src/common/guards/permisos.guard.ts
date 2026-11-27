import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISOS_KEY } from '../decorators/permisos.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

interface RequestWithMeta {
  rolCodigo?: string;
  negocioId?: string;
  user?: { es_admin_global?: boolean };
}

@Injectable()
export class PermisosGuard implements CanActivate {
  private readonly logger = new Logger(PermisosGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const permisos = this.reflector.getAllAndOverride<string[]>(PERMISOS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!permisos?.length) return true;

    const req = context.switchToHttp().getRequest<RequestWithMeta>();

    if (req.user?.es_admin_global) return true;

    if (!req.rolCodigo || !req.negocioId) {
      throw new ForbiddenException('Contexto de negocio requerido');
    }

    if (req.rolCodigo === 'CLIENTE') {
      const permisosCliente = [
        'servicio.ver',
        'empleado.ver',
        'cola.ver',
        'cola.crear_presencial',
        'cita.ver',
        'cita.gestionar',
      ];
      const tienePermisoCliente = permisos.every((p) =>
        permisosCliente.includes(p),
      );
      if (!tienePermisoCliente) {
        throw new ForbiddenException(
          `Permisos insuficientes. Requeridos: ${permisos.join(', ')}`,
        );
      }
      return true;
    }

    const cacheKey = `permisos:rol:${req.negocioId}:${req.rolCodigo}`;
    let permisosRol: string[] = [];

    // Cache Redis TTL 5min
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      permisosRol = JSON.parse(cached) as string[];
    } else {
      const rol = await this.prisma.roles.findFirst({
        where: {
          codigo: req.rolCodigo,
          OR: [{ negocio_id: req.negocioId }, { negocio_id: null }],
        },
        include: { rol_permisos: { include: { permisos: true } } },
      });

      permisosRol =
        rol?.rol_permisos.map((rp) => rp.permisos?.codigo ?? '').filter(Boolean) ?? [];

      await this.redis.set(cacheKey, JSON.stringify(permisosRol), 300);
    }

    const tienePermiso = permisos.every((p) => permisosRol.includes(p));

    if (!tienePermiso) {
      throw new ForbiddenException(
        `Permisos insuficientes. Requeridos: ${permisos.join(', ')}`,
      );
    }

    return true;
  }
}
