import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';

interface RequestWithRole {
  rolCodigo?: string;
  user?: { es_admin_global?: boolean };
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!roles?.length) return true;

    const req = context.switchToHttp().getRequest<RequestWithRole>();

    // Superadmin bypasea cualquier rol
    if (req.user?.es_admin_global) return true;

    if (!req.rolCodigo || !roles.includes(req.rolCodigo)) {
      throw new ForbiddenException(
        `Requiere uno de los roles: ${roles.join(', ')}`,
      );
    }

    return true;
  }
}
