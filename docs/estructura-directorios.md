# Estructura de Directorios — Backend (`src/`)

> Stack: NestJS · Prisma · PostgreSQL/PostGIS · Redis · Socket.IO  
> Cada módulo sigue el patrón: `module → controller → service → dto`

---

## Raíz de `src/`

| Archivo | Qué hace |
|---|---|
| `main.ts` | **Punto de entrada.** Inicializa Helmet, CORS, ValidationPipe global, prefijo `/api/v1`, shutdown hooks y levanta el servidor en el puerto configurado. |
| `app.module.ts` | **Módulo raíz.** Importa y ensambla todos los módulos del sistema. Registra middleware, interceptores globales (RLS, Transform, Logging) y el filtro de excepciones global. |
| `app.controller.ts` | Controlador raíz mínimo (health check `GET /`). |
| `app.service.ts` | Servicio raíz mínimo asociado al controlador raíz. |

---

## `auth/` — Autenticación y sesiones

| Archivo | Qué hace |
|---|---|
| `auth.module.ts` | Declara el módulo, registra las estrategias JWT (Passport) y las dependencias externas (Redis, Mail). |
| `auth.controller.ts` | Endpoints: `POST /auth/registro`, `/auth/login`, `/auth/logout`, `/auth/refresh`, `/auth/perfil`, `/auth/cambiar-clave`, `/auth/recuperar-clave`, `/auth/restablecer-clave`. |
| `auth.service.ts` | Lógica: valida credenciales, genera/invalida tokens JWT access + refresh en Redis, hashea contraseñas con bcrypt. |
| `password-recovery.service.ts` | Genera OTP de recuperación, lo almacena en Redis con TTL y llama al servicio de correo para enviarlo. |
| `dispositivos.controller.ts` | Endpoints CRUD de dispositivos de un usuario: registrar, listar y revocar dispositivos (push tokens FCM). |
| `strategies/jwt.strategy.ts` | Estrategia Passport que valida el Access Token (Bearer). Extrae el payload y lo inyecta en `req.user`. |
| `strategies/jwt-refresh.strategy.ts` | Estrategia Passport que valida el Refresh Token. Verifica que no haya sido revocado en Redis. |
| `dto/` | Shapes de entrada: `LoginDto`, `RegistroClienteDto`, `OlvideClave​Dto`, `RestablecerClaveDto`, `RefreshTokenDto`. |

---

## `usuarios/` — Gestión de cuentas de usuario

| Archivo | Qué hace |
|---|---|
| `usuarios.module.ts` | Declara el módulo de usuarios. |
| `usuarios.controller.ts` | Endpoints: `GET /usuarios/perfil`, `PUT /usuarios/perfil`, `GET /usuarios/preferencias`, `PUT /usuarios/preferencias`, `GET /usuarios/historial-citas`. |
| `usuarios.service.ts` | CRUD del perfil, preferencias de notificación e historial de citas de un usuario autenticado. |
| `dto/usuarios.dto.ts` | `ActualizarPerfilDto`, `ActualizarPreferenciasDto`. |

---

## `negocios/` — Negocios y sus establecimientos

| Archivo | Qué hace |
|---|---|
| `negocios.module.ts` | Declara el módulo. Importa `GeoModule` para PostGIS. |
| `negocios.controller.ts` | Endpoints del negocio raíz: `GET/PUT /negocios/mi-negocio`, feriados, configuración de horarios y miembros del negocio. |
| `negocios.service.ts` | Lógica de CRUD del negocio, feriados, miembros (`negocios_usuarios`). |
| `establecimientos.controller.ts` | Endpoints de sucursales: `GET/POST /establecimientos`, `GET/PUT/DELETE /establecimientos/:id`, fotos, horarios especiales. |
| `establecimientos.service.ts` | CRUD de establecimientos, fotos (`fotos_establecimiento`), zona PostGIS (`punto_geo`), horarios especiales. |
| `dto/` | `CreateEstablecimientoDto`, `UpdateEstablecimientoDto`, `CreateFotoEstablecimientoDto`, `CrearFeriadoDto`, `UpdateNegocioDto`. |

---

## `empleados/` — Empleados (barberos/estilistas)

| Archivo | Qué hace |
|---|---|
| `empleados.module.ts` | Declara el módulo. |
| `empleados.controller.ts` | Endpoints: `GET/POST /empleados`, `GET/PUT/DELETE /empleados/:id`, sucursales asignadas (`/empleados/:id/sucursales`), disponibilidad en cola. |
| `empleados.service.ts` | CRUD de empleados, asignación a establecimientos (`empleado_establecimientos`), cálculo de disponibilidad para cola. |
| `horarios.service.ts` | Gestión de horarios de trabajo y ausencias de empleados (vacaciones, permisos). |
| `dto/` | `CreateEmpleadoDto`, `UpdateEmpleadoDto`, `CreateHorarioDto`, `CreateAusenciaDto`. |

---

## `servicios/` — Catálogo de servicios del negocio

| Archivo | Qué hace |
|---|---|
| `servicios.module.ts` | Declara el módulo. |
| `servicios.controller.ts` | Endpoints: categorías de servicio (`GET/POST/PUT/DELETE`), servicios (`GET/POST/PUT/DELETE`), overrides por establecimiento (precio/duración distinto por sucursal). |
| `servicios.service.ts` | CRUD de `categorias_servicio`, `servicios` y `servicios_establecimiento` (overrides). |
| `dto/` | `CreateCategoriaServicioDto`, `CreateServicioDto`, `UpdateServicioDto`, `UpsertServicioOverrideDto`. |

---

## `citas/` — Agenda de citas

| Archivo | Qué hace |
|---|---|
| `citas.module.ts` | Declara el módulo. |
| `citas.controller.ts` | Endpoints: `GET/POST /citas`, `GET/PUT/DELETE /citas/:id`, `POST /citas/:id/checkin`, slots disponibles. |
| `citas.service.ts` | Crea/cancela/reagenda citas. Valida solapamiento de horarios. Llama a notificaciones. |
| `disponibilidad-citas.service.ts` | Calcula los slots libres de un empleado en una fecha dada, cruzando horarios + citas existentes + ausencias. |
| `dto/` | `CrearCitaDto`, `ReprogramarCitaDto`, `CheckinCitaDto`. |

---

## `colas/` — Sistema de colas de espera (walk-in)

| Archivo | Qué hace |
|---|---|
| `colas.module.ts` | Declara el módulo. Importa Redis para el lock distribuido. |
| `colas.controller.ts` | Endpoints: `GET/POST /colas`, tickets (`GET/POST/PUT /colas/tickets`), `POST /colas/tickets/:id/llamar`, `/pausar`, `/completar`, `/cancelar`, `/transferir`, historial de estados. |
| `colas.service.ts` | Lógica de negocio de la cola: estado de la cola, transiciones de estado del ticket, cálculo de tiempo de espera estimado. |
| `disponibilidad-cola.service.ts` | Verifica si un empleado tiene cupo disponible antes de agregar un ticket. |
| `lock.service.ts` | Lock distribuido sobre Redis (`SET NX PX`) para evitar condición de carrera al asignar tickets concurrentemente. |
| `dto/` | `CrearTicketDto`, `CancelarTicketDto`, `TransferirTicketDto`, `AgregarServicioTicketDto`. |

---

## `ventas/` — Punto de venta, caja y gastos

| Archivo | Qué hace |
|---|---|
| `ventas.module.ts` | Declara el módulo. |
| `ventas.service.ts` | Lógica compartida: validaciones de caja, cálculo de totales, aplicación de descuentos, escritura en Outbox para eventos. |
| `ordenes.controller.ts` | Endpoints de órdenes de venta: `GET/POST /ventas/ordenes`, `GET /ventas/ordenes/:id`, `POST /ventas/ordenes/:id/pagar`. |
| `caja.controller.ts` | Endpoints de sesión de caja: `POST /ventas/caja/abrir`, `POST /ventas/caja/cerrar`, `GET /ventas/caja/estado`. |
| `caja.service.ts` | Abre/cierra sesión de caja, registra arqueo de fondos. |
| `gastos.controller.ts` | Endpoints de gastos: `GET/POST /ventas/gastos`, `GET/DELETE /ventas/gastos/:id`. |
| `dto/` | `CrearOrdenVentaDto`, `PagoOrdenDto`, `AbrirCajaDto`, `CerrarCajaDto`, `CrearGastoDto`. |

---

## `inventario/` — Stock, productos y compras

| Archivo | Qué hace |
|---|---|
| `inventario.module.ts` | Declara el módulo. |
| `inventario.service.ts` | Lógica de movimientos de stock, alertas de stock bajo, ajustes de inventario. |
| `productos.controller.ts` | Endpoints de productos: `GET/POST /inventario/productos`, `GET/PUT /inventario/productos/:id`, categorías de producto. |
| `proveedores.controller.ts` | Endpoints de proveedores: `GET/POST /inventario/proveedores`, `GET/PUT/DELETE /inventario/proveedores/:id`. |
| `compras.controller.ts` | Endpoints de compras de stock: `GET /inventario/movimientos/compras`, `GET /inventario/movimientos/compras/:id`. |
| `dto/` | `ProductoDto` (Crear/ActualizarProducto, ActualizarCategoriaProducto), `ProveedorDto`, `CompraAjusteDto`. |

---

## `comisiones/` — Comisiones de empleados

| Archivo | Qué hace |
|---|---|
| `comisiones.module.ts` | Declara el módulo. |
| `comisiones.controller.ts` | Endpoints: `GET/POST /comisiones/reglas`, `GET/PUT/DELETE /comisiones/reglas/:id`, `GET /comisiones/liquidaciones`, `POST /comisiones/liquidaciones/calcular`. |
| `comisiones.service.ts` | Aplica reglas de comisión (porcentaje fijo, por servicio) sobre las ventas del período y genera la liquidación. |
| `dto/comisiones.dto.ts` | `CrearReglaComisionDto`, `CalcularLiquidacionDto`. |

---

## `fidelidad/` — Programa de puntos de fidelización

| Archivo | Qué hace |
|---|---|
| `fidelidad.module.ts` | Declara el módulo. |
| `fidelidad.controller.ts` | Endpoints: `GET /fidelidad/puntos`, `POST /fidelidad/canjear`, `GET /fidelidad/historial`. |
| `fidelidad.service.ts` | Acumula puntos por venta completada, valida canje, registra transacciones en `transacciones_fidelidad`. |
| `dto/fidelidad.dto.ts` | `CanjearPuntosDto`. |

---

## `reportes/` — Business Intelligence

| Archivo | Qué hace |
|---|---|
| `reportes.module.ts` | Declara el módulo. |
| `reportes.controller.ts` | Endpoints: `GET /reportes/ingresos`, `/ocupacion`, `/servicios-populares`, `/inventario-bajo`, `/rendimiento-barberos`. |
| `reportes.service.ts` | Consultas analíticas (groupBy, sum, count) sobre Prisma. Agrega datos para dashboards. Sin mutaciones de estado. |

---

## `rbac/` — Control de acceso basado en roles

| Archivo | Qué hace |
|---|---|
| `rbac.module.ts` | Declara el módulo. |
| `rbac.controller.ts` | Endpoints: `GET/POST /rbac/roles`, `GET/PUT/DELETE /rbac/roles/:id`, permisos de un rol, miembros con roles, `DELETE /rbac/miembros/:id`. |
| `rbac.service.ts` | Asigna/revoca roles a usuarios del negocio, lista permisos de un rol desde `roles_permisos`. |
| `dto/rbac.dto.ts` | `CrearRolDto`, `ActualizarRolDto`, `AsignarRolDto`. |

---

## `notificaciones/` — Push, in-app y WebSocket

| Archivo | Qué hace |
|---|---|
| `notificaciones.module.ts` | Declara el módulo. Importa `SocketIoModule`. |
| `notificaciones.controller.ts` | Endpoints: `GET /notificaciones`, `PUT /notificaciones/:id/leer`, `POST /notificaciones/difusion`. |
| `notificaciones.service.ts` | Persiste notificaciones en DB, emite eventos WebSocket al usuario, llama a FCM para push. |
| `notificaciones.gateway.ts` | **Gateway Socket.IO.** Maneja conexiones WS, autenticación por token en handshake, rooms por `negocio_id`. Emite eventos en tiempo real (nuevo ticket, llamada de turno, etc.). |
| `dto/difusion.dto.ts` | `DifusionDto` (mensaje masivo a todos los clientes del negocio). |

---

## `auditoria/` — Log de auditoría

| Archivo | Qué hace |
|---|---|
| `auditoria.module.ts` | Declara el módulo. |
| `auditoria.controller.ts` | `GET /auditoria/logs` — listado paginado con filtros (usuario, acción, fecha). Solo superadmin o admin de negocio. |
| `auditoria.service.ts` | Lee `audit_logs` de la DB. Otros módulos escriben en esta tabla a través de un interceptor o llamada directa. |

---

## `suscripciones/` — Planes SaaS del negocio

| Archivo | Qué hace |
|---|---|
| `suscripciones.module.ts` | Declara el módulo. |
| `suscripciones.controller.ts` | Endpoints: `GET /suscripciones/mi-plan`, `GET /suscripciones/historial`, `GET /suscripciones/facturas`, `GET /suscripciones/facturas/:id`, `POST /suscripciones/suscribir`. |
| `suscripciones.service.ts` | Lee el plan activo del negocio, historial de pagos, facturas. Llama al gateway de pago para suscribirse. |
| `dto/suscripciones.dto.ts` | `SuscribirDto` (plan_id, método de pago). |

---

## `superadmin/` — Panel de administración de la plataforma

| Archivo | Qué hace |
|---|---|
| `superadmin.module.ts` | Declara el módulo. Guard de rol `SUPERADMIN` aplicado a nivel de módulo. |
| `superadmin.controller.ts` | Endpoints exclusivos del superadmin: gestión de negocios, planes SaaS, cuotas extra, cobertura geográfica, estadísticas globales de la plataforma. |
| `superadmin.service.ts` | CRUD de planes, activación/suspensión de negocios, ajuste de cuotas (`extra_establecimientos`, `extra_empleados`, `extra_productos`). |
| `dto/` | `PlanSaasDto`, `GeoSuperadminDto`. |

---

## `geo/` — Búsqueda geoespacial

| Archivo | Qué hace |
|---|---|
| `geo.module.ts` | Declara el módulo. Exporta `GeoService` para uso en otros módulos. |
| `geo.controller.ts` | `GET /geo/cobertura` — zonas de cobertura disponibles. |
| `establecimientos-busqueda.controller.ts` | `GET /establecimientos/cercanos` — busca establecimientos dentro de un radio (metros) usando PostGIS `ST_DWithin`. |
| `geo.service.ts` | Ejecuta consultas PostGIS con `$queryRaw`. Convierte `radio_metros → radio_km` para `ST_DWithin`. Devuelve establecimientos con distancia calculada. |
| `dto/buscar-establecimientos.dto.ts` | `EstablecimientosCercanosDto` (`lat`, `lng`, `radio_metros`). |

---

## `social/` — Contenido social (fotos, reseñas, seguimientos)

| Archivo | Qué hace |
|---|---|
| `social.module.ts` | Declara el módulo. |
| `social.controller.ts` | Endpoints: fotos de usuario/establecimiento, reseñas (`GET/POST/DELETE`), seguir/dejar de seguir establecimientos, feed. |
| `social.service.ts` | CRUD de `reseñas`, `fotos_usuario`, `seguidores_establecimiento`. Calcula rating promedio. |
| `storage.service.ts` | Wrapper sobre Firebase Storage / S3 para subir y eliminar imágenes. Devuelve URL pública. |
| `dto/social.dto.ts` | `CrearReseñaDto`, `SubirFotoDto`. |

---

## `mail/` — Correo electrónico transaccional

| Archivo | Qué hace |
|---|---|
| `mail.module.ts` | Declara el módulo. |
| `mail.controller.ts` | `POST /mail/test` — endpoint de prueba para enviar un correo de ejemplo (solo dev/staging). |
| `mailgun.service.ts` | Wrapper sobre la API de Mailgun. Envía emails con plantillas HTML. Usado por `auth`, `notificaciones`, etc. |
| `dto/send-test-email.dto.ts` | `SendTestEmailDto` (`to`, `subject`, `body`). |

---

## `infra/` — Infraestructura interna

| Archivo | Qué hace |
|---|---|
| `infra.controller.ts` | Endpoints internos (no expuestos al cliente): `GET /infra/outbox/pendientes` (lista eventos del outbox sin procesar), `POST /infra/outbox/:id/procesado` (marca un evento como procesado). Usados por workers o scripts de mantenimiento. |

---

## `workers/` — Tareas en segundo plano (BullMQ / cron)

| Archivo | Qué hace |
|---|---|
| `workers.module.ts` | Registra todos los workers como providers. Importa las colas de Bull. |
| `outbox.worker.ts` | Procesa la tabla `outbox` periódicamente: lee eventos `PENDIENTE`, los publica en el bus de eventos (WebSocket / FCM / email) y los marca `PROCESADO`. Patrón Outbox garantiza consistencia eventual. |
| `notificacion.worker.ts` | Procesa la cola de notificaciones push: llama a FCM en batch, maneja reintentos y errores de token inválido. |
| `pago.worker.ts` | Reintentos de pagos fallidos y actualización de estado de suscripciones vencidas. |
| `reporte.worker.ts` | Genera reportes pre-calculados en horario de baja carga (cron nocturno) y los cachea en Redis. |
| `limpieza.worker.ts` | Limpieza periódica: tokens de refresh expirados, sesiones de Redis huérfanas, archivos temporales de Storage. |

---

## `common/` — Infraestructura transversal (compartida por todos los módulos)

### `common/guards/` — Guardias de acceso

| Archivo | Qué hace |
|---|---|
| `jwt-auth.guard.ts` | Valida que la request tenga un Access Token válido. Extiende `AuthGuard('jwt')` de Passport. Las rutas públicas se saltan con el decorator `@Public()`. |
| `roles.guard.ts` | Verifica que el rol del usuario (`req.user.rol`) esté en la lista de roles permitidos declarada con `@Roles(...)`. |
| `permisos.guard.ts` | Verificación granular: comprueba que el usuario tenga el permiso específico (ej: `crear:citas`) declarado con `@RequierePermiso(...)`. Consulta `roles_permisos` en DB. |
| `tenant.guard.ts` | Garantiza que el `negocio_id` del token coincida con el recurso que se solicita. Previene acceso cross-tenant. |
| `suscripcion.guard.ts` | Bloquea la request si la suscripción del negocio está vencida o suspendida. |

### `common/interceptors/` — Interceptores (middleware de NestJS)

| Archivo | Qué hace |
|---|---|
| `rls.interceptor.ts` | **Row-Level Security.** Antes de cada request, ejecuta `SET LOCAL app.negocio_id = '...'` en Postgres vía AsyncLocalStorage. Garantiza que Prisma solo vea registros del tenant activo. |
| `tenant.interceptor.ts` | Extrae el `negocio_id` del JWT y lo almacena en el contexto de la request para uso posterior en servicios. |
| `transform.interceptor.ts` | Envuelve todas las respuestas exitosas en el envelope estándar: `{ exito: true, codigo: 200, datos: {...}, meta: {...} }`. |
| `logging.interceptor.ts` | Loguea cada request (método, ruta, duración en ms, status). Escribe en `audit_logs` para trazabilidad. |

### `common/filters/` — Filtros de excepción

| Archivo | Qué hace |
|---|---|
| `http-exception.filter.ts` | Captura todas las `HttpException` de NestJS y las formatea en el envelope de error estándar: `{ exito: false, codigo, error_tipo, mensaje, detalles }`. |
| `prisma-exception.filter.ts` | Captura errores de Prisma (`P2002` unique, `P2025` not found, etc.) y los convierte en respuestas HTTP legibles (409, 404, 400) en lugar de exponer el error raw de DB. |

### `common/decorators/` — Decoradores custom

| Archivo | Qué hace |
|---|---|
| `current-user.decorator.ts` | `@CurrentUser()` — extrae `req.user` del contexto de ejecución. Evita acceder a `req` directamente en los controladores. |
| `negocio-id.decorator.ts` | `@NegocioId()` — extrae el `negocio_id` del JWT. Shortcut limpio para usarlo en parámetros de métodos. |
| `roles.decorator.ts` | `@Roles('ADMIN', 'EMPLEADO')` — metadato para `roles.guard.ts`. |
| `permisos.decorator.ts` | `@RequierePermiso('crear:citas')` — metadato para `permisos.guard.ts`. |
| `public.decorator.ts` | `@Public()` — marca una ruta como pública, saltando `jwt-auth.guard.ts`. |

### `common/middleware/`

| Archivo | Qué hace |
|---|---|
| `idempotency.middleware.ts` | Detecta requests duplicadas usando el header `Idempotency-Key`. Si ya fue procesada, retorna la respuesta cacheada en Redis. Crítico para evitar doble cobro en ventas. |

### `common/pipes/`

| Archivo | Qué hace |
|---|---|
| `parse-uuid.pipe.ts` | Valida que un parámetro de ruta sea un UUID v4 válido. Lanza `400` si no lo es, antes de llegar al servicio. |
| `validation.pipe.ts` | Instancia customizada de `ValidationPipe` con configuración del proyecto. |

### `common/prisma/`

| Archivo | Qué hace |
|---|---|
| `prisma.module.ts` | Módulo global que exporta `PrismaService`. Importado una sola vez en `AppModule`. |
| `prisma.service.ts` | Extiende `PrismaClient`. Implementa `onModuleInit` (conectar) y `onModuleDestroy` (desconectar). Expone `withRls(callback)` para ejecutar queries dentro del contexto RLS correcto. |
| `rls.context.ts` | AsyncLocalStorage que almacena el `negocio_id` activo del request. `RlsInterceptor` escribe aquí; `PrismaService.withRls()` lo lee para configurar el contexto de Postgres. |

### `common/redis/`

| Archivo | Qué hace |
|---|---|
| `redis.module.ts` | Módulo global que crea y exporta el cliente `ioredis`. Configura host, port y password desde variables de entorno. |
| `redis.service.ts` | Wrapper sobre `ioredis`: métodos `get`, `set`, `del`, `setex`. Usado para tokens, locks, cache de reportes e idempotencia. |

### `common/types/`

| Archivo | Qué hace |
|---|---|
| `jwt-payload.interface.ts` | Interface TypeScript del payload JWT: `sub` (usuario_id), `negocio_id`, `rol`, `permisos[]`, `iat`, `exp`. |
| `pagination.dto.ts` | DTO genérico reutilizable: `page`, `limit`, `orden`, `direccion`. Aplicado en listados paginados. |
| `response.dto.ts` | Tipos TypeScript del envelope de respuesta estándar (`RespuestaExito<T>`, `RespuestaError`). |

---

## `config/` — Configuración de servicios externos

| Archivo | Qué hace |
|---|---|
| `app.config.ts` | Variables generales: `PORT`, `API_VERSION`, `NODE_ENV`, `ALLOWED_ORIGINS`. |
| `config.validation.ts` | Schema Joi que valida que todas las variables de entorno requeridas existan al arrancar. El servidor no inicia si falta alguna. |
| `database.config.ts` | `DATABASE_URL` para Prisma (PostgreSQL con PostGIS). |
| `jwt.config.ts` | Secretos y TTLs de access token y refresh token. |
| `redis.config.ts` | Host, puerto y contraseña de Redis. |
| `firebase.config.ts` | Credenciales de Firebase Admin SDK (para FCM push y Storage). |
| `mailgun.config.ts` | API key y dominio de Mailgun para emails transaccionales. |
| `resend.config.ts` | API key de Resend (alternativa a Mailgun). |
| `twilio.config.ts` | Credenciales de Twilio para SMS. |
| `sentry.config.ts` | DSN de Sentry para monitoreo de errores en producción. |

---

## `clientes/` — Clientes del negocio

| Archivo | Qué hace |
|---|---|
| `clientes.module.ts` | Declara el módulo. |
| `clientes.controller.ts` | Endpoints: `GET/POST /clientes`, `GET/PUT/DELETE /clientes/:id`, historial de visitas, notas internas. |
| `clientes.service.ts` | CRUD de `clientes`. Registra visitas. Aplica búsqueda por nombre/teléfono. |
| `fidelizacion.service.ts` | Sub-servicio que acumula puntos de fidelidad al cliente cuando se completa una venta. |
| `dto/clientes.dto.ts` | `CrearClienteDto`, `ActualizarClienteDto`. |

---

## Flujo de una Request (de extremo a extremo)

```
HTTP Request
  → main.ts (Helmet, CORS)
  → IdempotencyMiddleware         ← Redis: ¿request duplicada?
  → JwtAuthGuard                  ← Passport: valida Bearer token
  → TenantInterceptor             ← extrae negocio_id del JWT
  → RlsInterceptor                ← SET LOCAL app.negocio_id en Postgres
  → RolesGuard / PermisosGuard    ← autorización granular
  → SuscripcionGuard              ← plan activo?
  → TenantGuard                   ← no cross-tenant
  → ValidationPipe                ← valida y transforma el DTO
  → Controller method
  → Service (lógica de negocio)
  → PrismaService.withRls()       ← query con RLS activo
  → PostgreSQL (PostGIS + RLS)
  → TransformInterceptor          ← envuelve en { exito, datos, meta }
HTTP Response
```
