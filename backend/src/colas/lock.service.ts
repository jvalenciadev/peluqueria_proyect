import { Injectable } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';

type TxClient = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
>;

@Injectable()
export class LockService {
  /**
   * Adquiere un advisory lock transaccional por empleado_id en PostgreSQL.
   * No bloquea otras filas y se libera automáticamente al COMMIT/ROLLBACK.
   */
  async adquirirLockEmpleado(
    empleadoId: string,
    tx: TxClient,
  ): Promise<boolean> {
    const key = `cola:empleado:${empleadoId}`;
    const result = await tx.$queryRaw<Array<{ acquired: boolean }>>(Prisma.sql`
      SELECT pg_try_advisory_xact_lock(hashtext(${key})) AS acquired
    `);
    return result[0]?.acquired ?? false;
  }

  /**
   * Adquiere dos locks en orden ascendente determinista para prevenir deadlocks
   * durante transferencias de ticket entre barberos.
   */
  async adquirirLocksOrdenados(
    empleadoIdA: string,
    empleadoIdB: string,
    tx: TxClient,
  ): Promise<boolean> {
    if (empleadoIdA === empleadoIdB) {
      return this.adquirirLockEmpleado(empleadoIdA, tx);
    }

    const [primero, segundo] = [empleadoIdA, empleadoIdB].sort();
    const okPrimero = await this.adquirirLockEmpleado(primero, tx);
    if (!okPrimero) return false;

    return this.adquirirLockEmpleado(segundo, tx);
  }
}
