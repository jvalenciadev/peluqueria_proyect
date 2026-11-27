import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

interface RequestWithTenant {
  negocioId?: string;
  user?: { es_admin_global?: boolean };
}

/**
 * Verifica que el negocio tenga una suscripción activa.
 * Adjunta `req.planCodigo` para que los servicios puedan verificar límites.
 */
@Injectable()
export class SuscripcionGuard implements CanActivate {
  private readonly logger = new Logger(SuscripcionGuard.name);

  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestWithTenant & { planCodigo?: string }>();

    // Superadmin y rutas sin negocio → bypass
    if (req.user?.es_admin_global || !req.negocioId) return true;

    const suscripcion = await this.prisma.suscripciones_negocio.findFirst({
      where: {
        negocio_id: req.negocioId,
        estado: { in: ['ACTIVA', 'PRUEBA'] },
        fin_periodo_actual: { gt: new Date() },
      },
      include: { planes_suscripcion: true },
    });

    if (!suscripcion) {
      this.logger.warn(`Negocio ${req.negocioId} sin suscripción activa`);
      throw new ForbiddenException(
        'El negocio no tiene una suscripción activa. Por favor renueva tu plan.',
      );
    }

    req.planCodigo = suscripcion.planes_suscripcion?.codigo ?? undefined;
    return true;
  }
}
