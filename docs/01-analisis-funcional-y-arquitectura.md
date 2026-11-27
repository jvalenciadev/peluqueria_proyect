# Entregable 1: Análisis Funcional y Propuesta de Arquitectura (v2)

## 1. Actores del Sistema

| Actor                              | Alcance                       | Responsabilidades Principales                                                                                                                                                                                  |
| ---------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **SuperAdmin SaaS**                | Plataforma global             | Gestión de `planes_suscripcion` (cuotas de establecimientos, empleados, productos, publicaciones), `reglas_fidelidad` globales (15 cortes = cupón gratis), catálogos geográficos y moderación.                 |
| **Dueño / Admin de Negocio**       | Uno o varios negocios (`N:M`) | Configuración comercial, sucursales, catálogo de servicios/productos, inventario, reportes de ganancias, comisiones y suscripción SaaS.                                                                        |
| **Encargado de Sucursal / Cajero** | Establecimiento específico    | Operación de cola presencial, caja (`turnos_caja`, `ordenes_venta`, `pagos_clientes`), transferencias y ausencias del día.                                                                                     |
| **Empleado (Barbero/Estilista)**   | Uno o varios establecimientos | Atención de cola propia, inicio/pausa/fin de servicios, publicación de contenido en galería tipo TikTok y consulta de comisiones.                                                                              |
| **Cliente Global**                 | Plataforma global             | Búsqueda geoespacial PostGIS, consulta de precios/disponibilidad, solicitud de tickets, citas, compra de productos, cupones de fidelidad, feed social (likes/comentarios/seguir) y calificaciones verificadas. |
| **Cliente Invitado**               | Establecimiento (Presencial)  | Atención presencial sin requerir cuenta global previa.                                                                                                                                                         |

## 2. Módulos del Sistema

1. **Geografía Global:** `paises`, `departamentos`, `ciudades`.
2. **Identidad y RBAC Multi-Tenant:** `usuarios`, `roles`, `permisos`, `rol_permisos`, `miembros_negocio`.
3. **Tenants y Sucursales:** `negocios`, `establecimientos` (PostGIS), `fotos_establecimiento`.
4. **Suscripciones SaaS y Cuotas:** `planes_suscripcion`, `suscripciones_negocio`, `pagos_saas` (con triggers de límite en BD).
5. **Personal y Servicios:** `empleados`, `empleado_establecimientos`, `categorias_servicio`, `servicios`, `servicios_establecimiento`, `servicios_empleado`.
6. **Horarios y Disponibilidad:** `horarios_empleado`, `ausencias_empleado`, `feriados_establecimiento`.
7. **Clientes Globales:** `clientes`, `clientes_favoritos`, `dispositivos_usuario`.
8. **Citas y Colas en Tiempo Real (Core):** `citas_programadas`, `tickets_cola`, `ticket_servicios`, `historial_estados_ticket`, `estadisticas_duracion_servicio`.
9. **Productos, Inventario, POS, Gastos y Ganancias:** `categorias_producto`, `productos`, `proveedores`, `inventario_establecimiento`, `compras_stock`, `detalle_compras_stock`, `movimientos_inventario`, `turnos_caja`, `ordenes_venta`, `detalle_ordenes_venta`, `pagos_clientes`, `gastos_establecimiento`.
10. **Comisiones y Fidelidad Global:** `reglas_comision_empleado`, `comisiones_generadas`, `liquidaciones_comision`, `reglas_fidelidad`, `cupones`, `canjes_cupon`.
11. **Reputación y Social (Tipo TikTok):** `calificaciones`, `publicaciones`, `reacciones_publicacion`, `comentarios_publicacion`, `seguidores_establecimiento`.
12. **Notificaciones, Auditoría y Escala Nacional:** `notificaciones`, `auditoria_logs`, `eventos_outbox` (Transactional Outbox hacia Redis Pub/Sub), `claves_idempotencia`.

## 3. Decisiones Arquitectónicas Clave

- **Aislamiento Multi-Tenant (RLS + `SECURITY DEFINER`):** 50 tablas operativas protegidas con `FORCE ROW LEVEL SECURITY` usando `app_negocio_actual_id()` y `app_usuario_actual_id()`. Triggers de sistema usan `SECURITY DEFINER` con `search_path` fijo.
- **Separación Cita vs. Cola:** `citas_programadas` usa `EXCLUDE USING gist` para evitar solapamientos futuros; `tickets_cola` gestiona la cola en vivo por `(establecimiento_id, empleado_id)` con `uq_posicion_cola_activa`.
- **Escala Nacional (20,000+ usuarios):** PostgreSQL (puerto `5846`) como fuente de verdad + Redis (puerto `6389`) para caché de colas/PostGIS/contadores y Pub/Sub hacia WebSockets vía `eventos_outbox` + `pg_notify`. Videos servidos por Object Storage + HLS + CDN.
