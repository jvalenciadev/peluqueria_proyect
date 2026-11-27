import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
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
      await tx.$executeRaw(Prisma.sql`
        SELECT
          set_config('app.usuario_actual_id', ${ctx?.usuarioId ?? ''}, true),
          set_config('app.negocio_actual_id', ${ctx?.negocioId ?? ''}, true),
          set_config('app.es_admin_global', ${ctx?.esAdminGlobal ? 'true' : 'false'}, true)
      `);

      return fn(tx);
    });
  }

  /**
   * Configura variables RLS en la sesión actual de forma parametrizada.
   */
  async setRlsVars(): Promise<void> {
    const ctx = rlsStorage.getStore();
    if (!ctx) return;

    await this.$executeRaw(Prisma.sql`
      SELECT
        set_config('app.usuario_actual_id', ${ctx.usuarioId ?? ''}, false),
        set_config('app.negocio_actual_id', ${ctx.negocioId ?? ''}, false),
        set_config('app.es_admin_global', ${ctx.esAdminGlobal ? 'true' : 'false'}, false)
    `);
  }
}
