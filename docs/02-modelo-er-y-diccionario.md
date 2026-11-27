# Entregables 2 y 3: Modelo Entidad-Relación y Diccionario de Datos (Español v2)

## Entregable 2: Cardinalidades Principales

- **Geografía:** `paises` 1:N `departamentos` 1:N `ciudades` 1:N `establecimientos` / `clientes`.
- **Multi-Tenancy y RBAC:** `negocios` 1:N `establecimientos` 1:N `fotos_establecimiento`; `usuarios` N:M `negocios` vía `miembros_negocio` (`roles`, `establecimientos`); `roles` N:M `permisos` vía `rol_permisos`.
- **Suscripciones SaaS:** `planes_suscripcion` 1:N `suscripciones_negocio` 1:N `pagos_saas`.
- **Personal y Servicios:** `negocios` 1:N `empleados`; `empleados` N:M `establecimientos` vía `empleado_establecimientos`; `categorias_servicio` 1:N `servicios`; `establecimientos` N:M `servicios` vía `servicios_establecimiento`; `empleados` N:M `servicios` vía `servicios_empleado`.
- **Horarios:** `empleados` 1:N `horarios_empleado` / `ausencias_empleado`; `establecimientos` 1:N `feriados_establecimiento`.
- **Clientes, Favoritos y Dispositivos:** `usuarios` 1:1 `clientes`; `usuarios` 1:N `dispositivos_usuario`; `clientes` N:M `establecimientos`/`empleados` vía `clientes_favoritos`.
- **Colas y Citas:** `establecimientos`/`empleados` 1:N `citas_programadas` y `tickets_cola`; `tickets_cola` 1:N `ticket_servicios` y `historial_estados_ticket`; `tickets_cola` 1:1 `calificaciones`.
- **POS, Productos, Compras y Gastos:** `categorias_producto` 1:N `productos` 1:N `inventario_establecimiento` / `movimientos_inventario`; `proveedores` 1:N `compras_stock` 1:N `detalle_compras_stock`; `turnos_caja` 1:N `ordenes_venta` 1:N `detalle_ordenes_venta` y `pagos_clientes`; `establecimientos` 1:N `gastos_establecimiento`.
- **Fidelidad y Comisiones:** `reglas_fidelidad` 1:N `cupones` 1:1 `canjes_cupon`; `empleados` 1:1 `reglas_comision_empleado`; `detalle_ordenes_venta` 1:N `comisiones_generadas`; `liquidaciones_comision` 1:N `comisiones_generadas`.
- **Social, Notificaciones y Escala:** `publicaciones` 1:N `reacciones_publicacion` y `comentarios_publicacion`; `clientes` N:M `establecimientos` vía `seguidores_establecimiento`; `notificaciones`, `auditoria_logs`, `eventos_outbox`, `claves_idempotencia`.

---

## Entregable 3: Diccionario de Datos Resumido (58 Tablas Operativas en `public`)

> [!NOTE]
> La definición exacta de columnas, `CHECK`, índices parciales, `EXCLUDE USING gist`, triggers `SECURITY DEFINER` y políticas RLS reside en [00-schema.sql](file:///c:/Users/PROFE-JP/Desktop/PROYECTO/aaproyect-pe/sql/00-schema.sql).

### 1. Geografía e Identidad
| Tabla | Descripción | PK | FKs Principales | Restricciones Clave |
|---|---|---|---|---|
| `paises` | Países habilitados | `id` (`UUID`) | - | `UNIQUE(codigo_iso)` |
| `departamentos` | Departamentos/Estados | `id` (`UUID`) | `pais_id -> paises` | `UNIQUE(pais_id, nombre)` |
| `ciudades` | Ciudades | `id` (`UUID`) | `departamento_id -> departamentos` | `UNIQUE(departamento_id, nombre)` |
| `usuarios` | Cuentas globales | `id` (`UUID`) | - | `UNIQUE(LOWER(correo)) WHERE eliminado_en IS NULL` |
| `roles` | Roles sistema y por negocio | `id` (`UUID`) | `negocio_id -> negocios` | `UNIQUE` compuesto por alcance y código |
| `permisos` | Permisos granulares | `id` (`UUID`) | - | `UNIQUE(codigo)` |
| `rol_permisos` | Permisos por rol | `(rol_id, permiso_id)` | `roles`, `permisos` | PK compuesta |
| `miembros_negocio` | Usuarios asignados a negocios | `id` (`UUID`) | `negocio_id`, `usuario_id`, `rol_id`, `establecimiento_id` | `UNIQUE` por alcance |

### 2. Negocios, Establecimientos y Suscripciones SaaS
| Tabla | Descripción | PK | FKs Principales | Restricciones Clave |
|---|---|---|---|---|
| `negocios` | Raíz multi-tenant | `id` (`UUID`) | - | `UNIQUE(slug)`, `estado_negocio` |
| `establecimientos` | Sucursales con PostGIS | `id` (`UUID`) | `negocio_id`, `ciudad_id` | `ubicacion GEOGRAPHY(Point,4326)`, índice GiST, `UNIQUE(negocio_id, slug)` |
| `fotos_establecimiento` | Galería institucional | `id` (`UUID`) | `negocio_id`, `establecimiento_id` | - |
| `planes_suscripcion` | Planes y límites SuperAdmin | `id` (`UUID`) | - | `max_establecimientos`, `max_empleados`, `max_productos`, `max_publicaciones_mes` |
| `suscripciones_negocio` | Suscripción activa + extras | `id` (`UUID`) | `negocio_id`, `plan_id` | Índice único parcial en activas |
| `pagos_saas` | Facturación SaaS | `id` (`UUID`) | `negocio_id`, `suscripcion_id` | `UNIQUE(id_transaccion_pasarela)` |

### 3. Empleados, Servicios y Horarios
| Tabla | Descripción | PK | FKs Principales | Restricciones Clave |
|---|---|---|---|---|
| `empleados` | Barberos/Estilistas | `id` (`UUID`) | `negocio_id`, `usuario_id` | Trigger cuota plan |
| `empleado_establecimientos` | Asignación N:M a sucursales | `id` (`UUID`) | `negocio_id`, `empleado_id`, `establecimiento_id` | `UNIQUE(empleado_id, establecimiento_id)` |
| `categorias_servicio` | Categorías de servicio | `id` (`UUID`) | `negocio_id` | - |
| `servicios` | Catálogo maestro | `id` (`UUID`) | `negocio_id`, `categoria_id` | `precio_base >= 0`, `duracion_base_min > 0` |
| `servicios_establecimiento` | Overrides por sucursal | `id` (`UUID`) | `negocio_id`, `establecimiento_id`, `servicio_id` | `UNIQUE(establecimiento_id, servicio_id)` |
| `servicios_empleado` | Overrides por empleado | `id` (`UUID`) | `negocio_id`, `empleado_id`, `servicio_id` | `UNIQUE(empleado_id, servicio_id)` |
| `horarios_empleado` | Turnos recurrentes y descansos | `id` (`UUID`) | `negocio_id`, `empleado_id`, `establecimiento_id` | `dia_semana 0..6`, `hora_inicio < hora_fin` |
| `ausencias_empleado` | Vacaciones/permisos | `id` (`UUID`) | `negocio_id`, `empleado_id`, `establecimiento_id` | `inicia_en < termina_en` |
| `feriados_establecimiento` | Feriados/horarios especiales | `id` (`UUID`) | `negocio_id`, `establecimiento_id` | `UNIQUE(establecimiento_id, fecha_feriado)` |

### 4. Clientes, Citas y Colas (Core)
| Tabla | Descripción | PK | FKs Principales | Restricciones Clave |
|---|---|---|---|---|
| `clientes` | Perfil global del cliente | `id` (`UUID`) | `usuario_id`, `ciudad_defecto_id` | `UNIQUE(usuario_id)` |
| `clientes_favoritos` | Barberías y barberos favoritos | `id` (`UUID`) | `cliente_id`, `establecimiento_id`, `empleado_id` | `UNIQUE` parcial por sucursal/empleado |
| `dispositivos_usuario` | Tokens Push (FCM/APNs) | `id` (`UUID`) | `usuario_id` | `UNIQUE(token_push)` |
| `citas_programadas` | Reservas futuras | `id` (`UUID`) | `negocio_id`, `establecimiento_id`, `empleado_id`, `cliente_id` | `EXCLUDE USING gist` sin solapamientos |
| `tickets_cola` | Cola en vivo por empleado | `id` (`UUID`) | `negocio_id`, `establecimiento_id`, `empleado_id`, `cliente_id`, `cita_id`, `ticket_origen_id` | `uq_posicion_cola_activa`, triggers historial/fidelidad/outbox |
| `ticket_servicios` | Snapshot servicios del ticket | `id` (`UUID`) | `negocio_id`, `ticket_id`, `servicio_id` | `precio_unitario >= 0` |
| `historial_estados_ticket` | Auditoría de estados | `id` (`UUID`) | `negocio_id`, `ticket_id`, `cambiado_por_usuario_id` | Inmutable |
| `estadisticas_duracion_servicio` | Promedios reales para ETA/IA | `id` (`UUID`) | `negocio_id`, `establecimiento_id`, `empleado_id`, `servicio_id` | `UNIQUE(establecimiento_id, empleado_id, servicio_id)` |

### 5. Productos, Inventario, POS, Ganancias, Comisiones y Fidelidad
| Tabla | Descripción | PK | FKs Principales | Restricciones Clave |
|---|---|---|---|---|
| `categorias_producto` | Categorías de venta | `id` (`UUID`) | `negocio_id` | - |
| `productos` | Catálogo con costo/venta | `id` (`UUID`) | `negocio_id`, `categoria_id` | `UNIQUE(negocio_id, sku)` parcial, trigger cuota plan |
| `proveedores` | Proveedores de insumos | `id` (`UUID`) | `negocio_id` | `ruc_nit` |
| `inventario_establecimiento` | Stock por sucursal | `id` (`UUID`) | `negocio_id`, `establecimiento_id`, `producto_id` | `stock_actual >= 0`, `UNIQUE(establecimiento_id, producto_id)` |
| `compras_stock` | Compras/facturas a proveedores | `id` (`UUID`) | `negocio_id`, `establecimiento_id`, `proveedor_id`, `usuario_id` | Control de abastecimiento |
| `detalle_compras_stock` | Ítems de compra de stock | `id` (`UUID`) | `negocio_id`, `compra_id`, `producto_id` | Trigger `trg_incrementar_inventario_compra` |
| `movimientos_inventario` | Kárdex de inventario | `id` (`UUID`) | `negocio_id`, `establecimiento_id`, `producto_id`, `usuario_id` | Registrado automáticamente en ventas y compras |
| `turnos_caja` | Apertura y cierre de caja | `id` (`UUID`) | `negocio_id`, `establecimiento_id`, `usuario_cajero_id` | Control de diferencia |
| `ordenes_venta` | Boletas/ventas POS | `id` (`UUID`) | `negocio_id`, `establecimiento_id`, `turno_caja_id`, `ticket_id`, `cliente_id`, `cupon_id` | `subtotal` y `ganancia_bruta` sincronizados por trigger |
| `detalle_ordenes_venta` | Ítems (servicio o producto) | `id` (`UUID`) | `negocio_id`, `orden_id`, `servicio_id`, `producto_id`, `empleado_id` | `ganancia_linea` generada; descuenta stock |
| `pagos_clientes` | Historial y métodos de pago | `id` (`UUID`) | `negocio_id`, `establecimiento_id`, `orden_id`, `cliente_id` | `tipo_pago_cliente` (`QR_SIMPLE`, `TIGO_MONEY`, `EFECTIVO`, etc.) |
| `gastos_establecimiento` | Egresos operativos y adelantos | `id` (`UUID`) | `negocio_id`, `establecimiento_id`, `turno_caja_id`, `usuario_id` | Afecta arqueo de caja |
| `reglas_comision_empleado` | % servicio y producto | `id` (`UUID`) | `negocio_id`, `empleado_id` | `UNIQUE(empleado_id)` |
| `comisiones_generadas` | Comisiones devengadas | `id` (`UUID`) | `negocio_id`, `empleado_id`, `detalle_orden_id`, `liquidacion_id` | `monto_comision >= 0` |
| `liquidaciones_comision` | Recibos de pago de comisiones | `id` (`UUID`) | `negocio_id`, `empleado_id`, `usuario_pagador_id` | Agrupa comisiones pagadas por período |
| `reglas_fidelidad` | Reglas globales/por negocio | `id` (`UUID`) | `negocio_id` (NULL = global) | Default 15 cortes = 100% gratis |
| `cupones` | Cupones emitidos | `id` (`UUID`) | `regla_id`, `negocio_id`, `cliente_id` | `UNIQUE(codigo)` |
| `canjes_cupon` | Redención y reembolso SaaS | `id` (`UUID`) | `cupon_id`, `negocio_id`, `establecimiento_id`, `orden_id` | `UNIQUE(cupon_id)`, lock `FOR UPDATE` |

### 6. Reputación, Social (Tipo TikTok), Auditoría y Escala
| Tabla | Descripción | PK | FKs Principales | Restricciones Clave |
|---|---|---|---|---|
| `calificaciones` | Reseñas verificadas 1..5 | `id` (`UUID`) | `negocio_id`, `establecimiento_id`, `ticket_id`, `cliente_id`, `empleado_id` | `UNIQUE(ticket_id)`, solo `COMPLETADO` |
| `publicaciones` | Videos/Imágenes feed TikTok | `id` (`UUID`) | `negocio_id`, `establecimiento_id`, `empleado_id` | Contadores sincronizados por trigger |
| `reacciones_publicacion` | Likes de usuarios | `(publicacion_id, usuario_id)` | `publicaciones`, `usuarios` | PK compuesta |
| `comentarios_publicacion` | Comentarios y respuestas | `id` (`UUID`) | `publicacion_id`, `usuario_id`, `comentario_padre_id` | Soporte de hilos |
| `seguidores_establecimiento` | Suscripciones a barberías | `id` (`UUID`) | `cliente_id`, `establecimiento_id`, `empleado_id` | `UNIQUE` por cliente/sucursal/empleado |
| `notificaciones` | Notificaciones multicanal | `id` (`UUID`) | `negocio_id`, `usuario_id`, `ticket_id` | RLS por usuario/negocio |
| `auditoria_logs` | Auditoría forense global | `id` (`UUID`) | - | Alimentada por trigger `SECURITY DEFINER` |
| `eventos_outbox` | Transactional Outbox a Redis | `id` (`UUID`) | - | `secuencia` identidad + `pg_notify` |
| `claves_idempotencia` | Prevención de duplicados API | `id` (`UUID`) | `negocio_id`, `usuario_id` | `UNIQUE(clave_idempotencia, ruta_endpoint)` |
