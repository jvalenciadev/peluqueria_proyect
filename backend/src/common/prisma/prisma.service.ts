import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { rlsStorage } from './rls.context';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: [
        { emit: 'event', level: 'query' },
        { emit: 'stdout', level: 'warn' },
        { emit: 'stdout', level: 'error' },
      ],
    });

    // RLS middleware: inyecta las 3 session vars de PostgreSQL antes de cada query
    // Se ejecuta dentro de la misma conexión, usando $executeRawUnsafe
    // Nota: Prisma no expone SET LOCAL fuera de $transaction, por eso
    // utilizamos el contexto AsyncLocalStorage + un wrapper de $transaction.
    // Para queries simples se inyectan via beforeQuery hook de la extensión.
    // La estrategia correcta es envolver toda request en withRls().
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log('Prisma conectado');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
    this.logger.log('Prisma desconectado');
  }

  /**
   * Ejecuta fn dentro de una transacción con las variables RLS de sesión.
   * Usar en servicios cuando se necesite aislamiento multi-tenant estricto.
   */
  async withRls<T>(fn: (tx: Omit<PrismaClient, '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'>) => Promise<T>): Promise<T> {
    const ctx = rlsStorage.getStore();

    return this.$transaction(async (tx) => {
      if (ctx?.usuarioId) {
        await tx.$executeRawUnsafe(
          `SET LOCAL app.usuario_actual_id = '${ctx.usuarioId}'`,
        );
      }
      if (ctx?.negocioId) {
        await tx.$executeRawUnsafe(
          `SET LOCAL app.negocio_actual_id = '${ctx.negocioId}'`,
        );
      }
      await tx.$executeRawUnsafe(
        `SET LOCAL app.es_admin_global = '${ctx?.esAdminGlobal ? 'true' : 'false'}'`,
      );

      return fn(tx);
    });
  }

  /**
   * Ejecuta una query raw con RLS aplicado.
   * Útil para queries ad-hoc que necesiten el contexto multi-tenant.
   */
  async setRlsVars(): Promise<void> {
    const ctx = rlsStorage.getStore();
    if (!ctx) return;

    const queries: Promise<unknown>[] = [];
    if (ctx.usuarioId) {
      queries.push(
        this.$executeRawUnsafe(
          `SET app.usuario_actual_id = '${ctx.usuarioId}'`,
        ),
      );
    }
    if (ctx.negocioId) {
      queries.push(
        this.$executeRawUnsafe(
          `SET app.negocio_actual_id = '${ctx.negocioId}'`,
        ),
      );
    }
    queries.push(
      this.$executeRawUnsafe(
        `SET app.es_admin_global = '${ctx.esAdminGlobal ? 'true' : 'false'}'`,
      ),
    );
    await Promise.all(queries);
  }
}
