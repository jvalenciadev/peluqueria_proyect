# Entregable 7: Casos de Prueba Funcionales y Técnicos (v2)

| # | Escenario | Validación Esperada en BD |
|---|---|---|
| **1** | **Concurrencia en cola** | `pg_advisory_xact_lock` + índice único parcial `uq_posicion_cola_activa` impide posiciones duplicadas entre transacciones paralelas. |
| **2** | **Empleados con distintos horarios** | `horarios_empleado` filtra por `dia_semana`, bloques partidos y descansos (`es_descanso = true`). |
| **3** | **Servicios y tarifas por empleado** | `resolver_condiciones_servicio` prioriza `servicios_empleado` -> `servicios_establecimiento` -> `servicios`. |
| **4** | **Empleado fuera de horario** | Rechaza asignación cuando `inicio + duracion > hora_fin` del bloque vigente. |
| **5** | **Empleado ausente** | `ausencias_empleado` aprobadas excluyen al empleado durante `[inicia_en, termina_en]`. |
| **6** | **Cancelación de ticket** | `estado = 'CANCELADO'`, `posicion_cola = NULL`, compactación de cola y evento en `eventos_outbox`. |
| **7** | **Cliente no se presenta (`NO_ASISTIO`)** | Incrementa `clientes.cantidad_inasistencias` y libera posición. |
| **8** | **Servicio tarda más de lo previsto** | Recálculo de `inicio_estimado_en` y registro histórico en `estadisticas_duracion_servicio`. |
| **9** | **Transferencia de ticket** | Locks ordenados por UUID, ticket original `TRANSFERIDO` y nuevo ticket enlazado vía `ticket_origen_id`. |
| **10** | **Múltiples establecimientos** | Colas y stock (`inventario_establecimiento`) aislados por `establecimiento_id`. |
| **11** | **Aislamiento RLS multi-tenant** | Rol `saas_app` con `app.negocio_actual_id` solo ve sus registros en 50 tablas protegidas con `FORCE ROW LEVEL SECURITY`. |
| **12** | **Cuotas del SuperAdmin** | `trg_validar_cuota_plan` bloquea crear más establecimientos/empleados/productos que los permitidos por `planes_suscripcion` + extras. |
| **13** | **Venta POS, stock y ganancias** | `trg_descontar_inventario_venta` descuenta stock y registra `movimientos_inventario`; `trg_sincronizar_totales_orden` calcula `subtotal` y `ganancia_bruta`. |
| **14** | **Fidelidad 15 cortes y canje** | Al completar 15 tickets en `tickets_cola`, `trg_evaluar_fidelidad_ticket` emite cupón en `cupones` y notificación `CUPON_OTORGADO`; `trg_procesar_canje_cupon` bloquea doble canje. |
| **15** | **PostGIS cercanía** | `buscar_establecimientos_cercanos` ordena por `ST_Distance` con conteo de cola vigente del día. |
| **16** | **Módulo Social, Auditoría y Outbox** | Likes/comentarios actualizan contadores en `publicaciones`; `auditoria_logs`, `eventos_outbox` y `claves_idempotencia` registran cambios y previenen duplicados. |

## Scripts de Datos y Consultas
- [02-seed-datos-prueba.sql](file:///c:/Users/PROFE-JP/Desktop/PROYECTO/aaproyect-pe/sql/02-seed-datos-prueba.sql) (datos masivos persistentes para pruebas).
- [03-consultas-revision.sql](file:///c:/Users/PROFE-JP/Desktop/PROYECTO/aaproyect-pe/sql/03-consultas-revision.sql) (consultas operativas y analíticas).
