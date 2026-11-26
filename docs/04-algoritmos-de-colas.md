# Entregable 6: Reglas y Algoritmos de Colas en Tiempo Real (Español v2)

## Principios Generales
- **Unidad de cola:** `(establecimiento_id, empleado_id)`. Cada empleado tiene su propia cola por establecimiento.
- **Zona horaria:** Todo cálculo de horario laboral, descansos y feriados evalúa `now() AT TIME ZONE e.zona_horaria`.
- **Concurrencia:** Toda mutación de `posicion_cola` se ejecuta en transacción con `pg_advisory_xact_lock(hashtext(establecimiento_id || ':' || empleado_id))`.
- **Sincronización en Tiempo Real:** El trigger `trg_emitir_outbox_cola` registra el evento en `eventos_outbox` y dispara `pg_notify('outbox_eventos', ...)` para que el relay publique en **Redis Pub/Sub** (`cola:{establecimiento_id}:{empleado_id}`).

---

## 1. Seleccionar Empleado (`seleccionar_empleado`)

```text
FUNCIÓN seleccionar_empleado(establecimiento_id, servicio_ids[], empleado_preferido_id = NULL, ahora_ts):
    SI empleado_preferido_id != NULL:
        VERIFICAR empleado ACTIVO en empleado_establecimientos y habilitado en servicios_empleado para TODOS los servicio_ids[]
        VERIFICAR disponibilidad vigente hoy (horarios_empleado, ausencias_empleado, feriados_establecimiento)
        RETORNAR empleado_preferido_id

    candidatos = empleados ACTIVO en establecimiento_id con disponible_para_cola = true
                 QUE realicen TODOS los servicio_ids[]
    mejor_empleado = NULL
    menor_disponibilidad = +INFINITO

    PARA CADA emp EN candidatos:
        total_min = SUM(resolver_condiciones_servicio(establecimiento_id, emp.id, s).duracion_efectiva_min PARA s EN servicio_ids)
        libre_en = calcular_disponibilidad_empleado(establecimiento_id, emp.id, total_min, ahora_ts)
        SI libre_en != NULL Y libre_en < menor_disponibilidad:
            menor_disponibilidad = libre_en
            mejor_empleado = emp.id

    SI mejor_empleado == NULL:
        LANZAR ERROR "No hay empleados disponibles para cubrir el servicio en la jornada actual"
    RETORNAR mejor_empleado
```

---

## 2. Calcular Disponibilidad (`calcular_disponibilidad_empleado`)

```text
FUNCIÓN calcular_disponibilidad_empleado(establecimiento_id, empleado_id, duracion_requerida_min, ahora_ts):
    tz = obtener establecimientos.zona_horaria
    fecha_local = DATE(ahora_ts AT TIME ZONE tz)

    // 1. Validar feriado
    feriado = buscar feriados_establecimiento(establecimiento_id, fecha_local)
    SI feriado.esta_cerrado == true: RETORNAR NULL

    // 2. Bloques laborales, descansos, ausencias y citas futuras
    bloques   = horarios_empleado WHERE empleado_id, establecimiento_id, dia_semana, es_descanso = false, esta_activo = true
    descansos = horarios_empleado WHERE es_descanso = true
    ausencias = ausencias_empleado WHERE empleado_id AND esta_aprobado = true AND solapa hoy
    citas     = citas_programadas WHERE empleado_id AND estado IN ('CONFIRMADA','EN_RECEPCION') AND hoy

    // 3. Calcular fin estimado de cola actual
    cola_fin = ahora_ts
    SI existe ticket EN_ATENCION o PAUSADO en tickets_cola para (establecimiento_id, empleado_id):
        transcurrido = (ahora_ts - ticket.iniciado_en) - ticket.segundos_pausados
        restante = MAX(1 min, ticket.duracion_total_estimada_min - transcurrido)
        cola_fin = ahora_ts + restante
    PARA CADA ticket EN tickets_cola WHERE estado IN ('ESPERANDO','LLAMADO') ORDER BY nivel_prioridad DESC, posicion_cola ASC:
        cola_fin = MAX(cola_fin, ahora_ts) + ticket.duracion_total_estimada_min

    // 4. Primera ventana continua >= duracion_requerida_min
    cursor = cola_fin
    PARA CADA bloque EN bloques ORDENADOS POR hora_inicio:
        SI bloque.fin_ts <= cursor: CONTINUAR
        inicio_ventana = MAX(cursor, bloque.inicio_ts)
        proximo_bloqueo = MIN(bloque.fin_ts, siguiente inicio de descanso/ausencia/cita > inicio_ventana)
        SI (proximo_bloqueo - inicio_ventana) >= duracion_requerida_min:
            RETORNAR inicio_ventana

    RETORNAR NULL
```

---

## 3. Crear Ticket (`crear_ticket`)

```text
FUNCIÓN crear_ticket(negocio_id, establecimiento_id, cliente_id, invitado, servicio_ids[], empleado_preferido_id, origen, clave_idem, ahora_ts):
    // Verificar idempotencia en claves_idempotencia antes de mutar
    INICIAR TRANSACCIÓN
    empleado_id = seleccionar_empleado(establecimiento_id, servicio_ids, empleado_preferido_id, ahora_ts)
    EJECUTAR pg_advisory_xact_lock(hashtext(establecimiento_id || ':' || empleado_id))

    total_min = 0; total_precio = 0
    PARA CADA s_id EN servicio_ids:
        (precio, duracion) = resolver_condiciones_servicio(establecimiento_id, empleado_id, s_id)
        total_min += duracion; total_precio += precio

    est_inicio = calcular_disponibilidad_empleado(establecimiento_id, empleado_id, total_min, ahora_ts)
    SI est_inicio == NULL: ABORTAR "Empleado sin capacidad disponible"

    pos = asignar_posicion_cola(establecimiento_id, empleado_id, nivel_prioridad = 0)
    INSERTAR tickets_cola(..., posicion_cola = pos, duracion_total_estimada_min = total_min,
                          precio_total = total_precio, inicio_estimado_en = est_inicio,
                          fin_estimado_en = est_inicio + total_min, estado = 'ESPERANDO')
    INSERTAR ticket_servicios(...)
    // Triggers automáticos registran historial_estados_ticket, auditoria_logs y eventos_outbox
    CONFIRMAR TRANSACCIÓN
```

---

## 4. Asignar Posición (`asignar_posicion_cola`)

```text
FUNCIÓN asignar_posicion_cola(establecimiento_id, empleado_id, nivel_prioridad):
    max_pos = SELECT COALESCE(MAX(posicion_cola), 0)
              FROM tickets_cola
              WHERE establecimiento_id = establecimiento_id
                AND empleado_id = empleado_id
                AND estado IN ('ESPERANDO', 'LLAMADO', 'EN_ATENCION', 'PAUSADO')
    RETORNAR max_pos + 1
```

---

## 5. Calcular Tiempo Estimado (`calcular_eta`)

```text
FUNCIÓN calcular_eta(ticket_id, ahora_ts):
    t = obtener tickets_cola(ticket_id)
    dur_efectiva(ticket):
        PARA CADA ts EN ticket_servicios(ticket.id):
            stat = estadisticas_duracion_servicio(establecimiento_id, empleado_id, ts.servicio_id)
            SI stat.cantidad_muestras >= 5: usar stat.duracion_promedio_min SINO ts.duracion_estimada_min

    cursor = ahora_ts
    SI existe ticket EN_ATENCION/PAUSADO en la misma cola:
        restante = MAX(1, dur_efectiva(actual) - tiempo_activo_transcurrido)
        cursor = ahora_ts + restante

    PARA CADA previo EN cola con posicion_cola < t.posicion_cola AND estado IN ('ESPERANDO','LLAMADO'):
        cursor = cursor + dur_efectiva(previo)

    RETORNAR (inicio_estimado_en = cursor, fin_estimado_en = cursor + dur_efectiva(t))
```

---

## 6. Actualizar Estimaciones (`recalcular_etas_cola`)

```text
FUNCIÓN recalcular_etas_cola(establecimiento_id, empleado_id, ahora_ts):
    EJECUTAR pg_advisory_xact_lock(hashtext(establecimiento_id || ':' || empleado_id))
    PARA CADA t EN tickets_cola WHERE establecimiento_id, empleado_id AND estado IN ('ESPERANDO','LLAMADO') ORDER BY posicion_cola ASC:
        (nuevo_inicio, nuevo_fin) = calcular_eta(t.id, ahora_ts)
        SI ABS(nuevo_inicio - t.inicio_estimado_en) >= 3 minutos:
            ACTUALIZAR t.inicio_estimado_en = nuevo_inicio, t.fin_estimado_en = nuevo_fin
            // trg_emitir_outbox_cola emite evento actualizado hacia Redis
            SI retraso >= 10 minutos:
                INSERTAR notificaciones(ALERTA_RETRASO, t.usuario_id)
```

---

## 7. Gestionar Cancelaciones (`cancelar_ticket`)

```text
FUNCIÓN cancelar_ticket(ticket_id, usuario_id, motivo, es_inasistencia = false, ahora_ts):
    INICIAR TRANSACCIÓN
    t = SELECT * FROM tickets_cola WHERE id = ticket_id FOR UPDATE
    SI t.estado NOT IN ('ESPERANDO', 'LLAMADO', 'PAUSADO'): ABORTAR "Estado no cancelable"

    EJECUTAR pg_advisory_xact_lock(hashtext(t.establecimiento_id || ':' || t.empleado_id))
    pos_liberada = t.posicion_cola
    nuevo_estado = es_inasistencia ? 'NO_ASISTIO' : 'CANCELADO'

    UPDATE tickets_cola
    SET estado = nuevo_estado, posicion_cola = NULL, cancelado_en = ahora_ts, motivo_cancelacion = motivo
    WHERE id = ticket_id

    SI es_inasistencia AND t.cliente_id != NULL:
        UPDATE clientes SET cantidad_inasistencias = cantidad_inasistencias + 1 WHERE id = t.cliente_id

    UPDATE tickets_cola
    SET posicion_cola = posicion_cola - 1
    WHERE establecimiento_id = t.establecimiento_id AND empleado_id = t.empleado_id
      AND estado IN ('ESPERANDO', 'LLAMADO', 'EN_ATENCION', 'PAUSADO')
      AND posicion_cola > pos_liberada

    recalcular_etas_cola(t.establecimiento_id, t.empleado_id, ahora_ts)
    CONFIRMAR TRANSACCIÓN
```

---

## 8. Transferir Tickets (`transferir_ticket`)

```text
FUNCIÓN transferir_ticket(ticket_id, empleado_destino_id, usuario_id, motivo, ahora_ts):
    INICIAR TRANSACCIÓN
    t = SELECT * FROM tickets_cola WHERE id = ticket_id FOR UPDATE
    SI t.estado NOT IN ('ESPERANDO', 'LLAMADO', 'PAUSADO'): ABORTAR "No transferible"

    emp_1 = MIN(t.empleado_id, empleado_destino_id)
    emp_2 = MAX(t.empleado_id, empleado_destino_id)
    EJECUTAR pg_advisory_xact_lock(hashtext(t.establecimiento_id || ':' || emp_1))
    EJECUTAR pg_advisory_xact_lock(hashtext(t.establecimiento_id || ':' || emp_2))

    pos_liberada = t.posicion_cola
    UPDATE tickets_cola SET estado = 'TRANSFERIDO', posicion_cola = NULL, motivo_cancelacion = motivo WHERE id = t.id
    compactar_cola(t.establecimiento_id, t.empleado_id, pos_liberada)
    recalcular_etas_cola(t.establecimiento_id, t.empleado_id, ahora_ts)

    nueva_pos = asignar_posicion_cola(t.establecimiento_id, empleado_destino_id, t.nivel_prioridad)
    INSERTAR tickets_cola(..., empleado_id = empleado_destino_id, ticket_origen_id = t.id, posicion_cola = nueva_pos, estado = 'ESPERANDO')
    COPIAR ticket_servicios al nuevo ticket
    CONFIRMAR TRANSACCIÓN
```
