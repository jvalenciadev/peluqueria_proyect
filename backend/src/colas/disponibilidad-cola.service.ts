import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

type TxClient = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
>;

export interface ServicioResuelto {
  servicio_id: string;
  orden: number;
  precio_unitario: number;
  duracion_estimada_min: number;
}

@Injectable()
export class DisponibilidadColaService {
  /**
   * Retorna la fecha operativa actual en Bolivia (America/La_Paz) como Date UTC 00:00:00
   * para columnas PostgreSQL `@db.Date`.
   */
  obtenerFechaColaBolivia(): Date {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/La_Paz',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const isoDate = formatter.format(new Date()); // YYYY-MM-DD
    return new Date(`${isoDate}T00:00:00.000Z`);
  }

  /**
   * Resuelve precio y duración de cada servicio aplicando jerarquía de overrides:
   * 1) servicios_empleado -> 2) servicios_establecimiento -> 3) servicios (base).
   */
  async resolverServicios(
    negocioId: string,
    establecimientoId: string,
    empleadoId: string,
    servicioIds: string[],
    tx: TxClient,
  ): Promise<{
    items: ServicioResuelto[];
    precioTotal: number;
    duracionTotalMin: number;
  }> {
    const unicos = [...new Set(servicioIds)];
    const servicios = await tx.servicios.findMany({
      where: {
        id: { in: unicos },
        negocio_id: negocioId,
        esta_activo: true,
        eliminado_en: null,
      },
      include: {
        servicios_establecimiento: {
          where: { establecimiento_id: establecimientoId },
        },
        servicios_empleado: {
          where: { empleado_id: empleadoId },
        },
      },
    });

    if (servicios.length !== unicos.length) {
      throw new NotFoundException(
        'Uno o más servicios no existen o están inactivos',
      );
    }

    const mapa = new Map(servicios.map((s) => [s.id, s]));
    const items: ServicioResuelto[] = [];
    let precioTotal = 0;
    let duracionTotalMin = 0;

    servicioIds.forEach((srvId, idx) => {
      const srv = mapa.get(srvId);
      if (!srv) return;

      const ovEst = srv.servicios_establecimiento[0];
      const ovEmp = srv.servicios_empleado[0];

      if (ovEst && !ovEst.esta_activo) {
        throw new BadRequestException(
          `El servicio '${srv.nombre}' está deshabilitado en esta sucursal`,
        );
      }
      if (ovEmp && !ovEmp.esta_activo) {
        throw new BadRequestException(
          `El empleado no realiza el servicio '${srv.nombre}'`,
        );
      }

      const precio = Number(
        ovEmp?.precio_personalizado ??
          ovEst?.precio_personalizado ??
          srv.precio_base,
      );
      const duracion =
        ovEmp?.duracion_personalizada_min ??
        ovEst?.duracion_personalizada_min ??
        srv.duracion_base_min;

      precioTotal += precio;
      duracionTotalMin += duracion;
      items.push({
        servicio_id: srv.id,
        orden: idx + 1,
        precio_unitario: precio,
        duracion_estimada_min: duracion,
      });
    });

    return { items, precioTotal, duracionTotalMin };
  }

  /**
   * Calcula la siguiente posición y ventana estimada en cola para el empleado.
   */
  async calcularPosicionYVentana(
    establecimientoId: string,
    empleadoId: string,
    fechaCola: Date,
    duracionMin: number,
    tx: TxClient,
  ): Promise<{
    posicion: number;
    inicioEstimado: Date;
    finEstimado: Date;
    numeroTicket: string;
  }> {
    const activos = await tx.tickets_cola.findMany({
      where: {
        establecimiento_id: establecimientoId,
        empleado_id: empleadoId,
        fecha_cola: fechaCola,
        estado: { in: ['ESPERANDO', 'LLAMADO', 'EN_ATENCION', 'PAUSADO'] },
      },
      orderBy: { fin_estimado_en: 'desc' },
      select: { id: true, fin_estimado_en: true },
    });

    const ahora = new Date();
    const ultimoFin = activos[0]?.fin_estimado_en;
    const inicioEstimado =
      ultimoFin && ultimoFin > ahora ? new Date(ultimoFin) : ahora;
    const finEstimado = new Date(
      inicioEstimado.getTime() + duracionMin * 60_000,
    );

    const totalHoy = await tx.tickets_cola.count({
      where: {
        establecimiento_id: establecimientoId,
        fecha_cola: fechaCola,
      },
    });
    const numeroTicket = `T-${String(totalHoy + 1).padStart(3, '0')}`;

    return {
      posicion: activos.length + 1,
      inicioEstimado,
      finEstimado,
      numeroTicket,
    };
  }
}
