# Backend Architecture — Peluquerías SaaS Bolivia
> **Versión:** 2.0 — Documento Técnico L6+ Completo  
> **Fecha:** 2026-11-27 | **Plataforma:** SaaS Multi-Tenant Nacional  
> **Repositorio:** https://github.com/jvalenciadev/peluqueria_proyect

---

## Tabla de Contenidos

1. [Decisión de Stack — Justificación por Criterio de Ingeniería](#1-decisión-de-stack)
2. [Stack Tecnológico Completo con Versiones y Configuración](#2-stack-tecnológico-completo)
3. [Arquitectura de Capas — Separación de Responsabilidades](#3-arquitectura-de-capas)
4. [Estructura de Directorios — Clean Architecture Estricta](#4-estructura-de-directorios)
5. [Módulos del Sistema — Contrato y Responsabilidades](#5-módulos-del-sistema)
6. [Multi-Tenancy — Implementación RLS + Guards](#6-multi-tenancy)
7. [Autenticación y Autorización — JWT + RBAC + Sesiones](#7-autenticación-y-autorización)
8. [Motor de Reservas y Cola — Concurrencia y Locks](#8-motor-de-reservas-y-cola)
9. [Sistema de Colas Asíncronas — BullMQ Workers](#9-sistema-de-colas-asíncronas)
10. [WebSockets — Tiempo Real Multi-Tenant](#10-websockets)
11. [Estrategia de Caché — Redis por Capas](#11-estrategia-de-caché)
12. [Resiliencia — Outbox, Idempotencia, Circuit Breaker](#12-resiliencia)
13. [Base de Datos — Prisma, Migrations y Pool](#13-base-de-datos)
14. [Observabilidad — Logging, Métricas, APM, Alertas](#14-observabilidad)
15. [Testing — Estrategia por Capas](#15-testing)
16. [Dockerfile y Docker Compose — Infraestructura Local](#16-dockerfile-y-docker-compose)
17. [CI/CD — Pipeline GitHub Actions](#17-cicd)
18. [Variables de Entorno — Validación y Secretos](#18-variables-de-entorno)
19. [Convenciones y Estándares de Código](#19-convenciones-y-estándares)
20. [Hoja de Ruta de Implementación](#20-hoja-de-ruta)

---

## 1. Decisión de Stack

### 1.1 Por qué NestJS sobre las alternativas

| Criterio de Ingeniería | NestJS 10 (TS) | FastAPI (Python) | Express puro | Laravel (PHP) | Go (Fiber/Gin) |
|---|---|---|---|---|---|
| Tipado estricto end-to-end | ✅ TypeScript strict | ✅ Pydantic | ❌ Opcional | ⚠️ Parcial | ✅ |
| DI nativo (Inversión de dependencias) | ✅ Módulos + Providers | ❌ Depends() manual | ❌ | ✅ | ❌ |
| Guards RBAC declarativos por endpoint | ✅ `@Roles()` decorator | ❌ manual | ❌ | ✅ | ❌ |
| WebSockets nativos con adapter Redis | ✅ Gateway + Socket.IO | ⚠️ Starlette aparte | ⚠️ externo | ❌ | ⚠️ |
| Colas BullMQ integradas (`@nestjs/bullmq`) | ✅ | ❌ Celery separado | ❌ | ❌ | ❌ |
| RLS multi-tenant via interceptor | ✅ | ⚠️ middleware manual | ❌ | ❌ | ❌ |
| OpenAPI/Swagger automático con DTOs | ✅ `@nestjs/swagger` | ✅ Automático | ❌ manual | ⚠️ | ⚠️ |
| Escalado horizontal stateless nativo | ✅ | ✅ | ✅ | ⚠️ sessions | ✅ |
| Curva de aprendizaje para equipo JS | ✅ Bajo | ⚠️ Medio | ✅ Bajo | ⚠️ Distinto | 🔴 Alto |
| Ecosistema de testing (Jest integrado) | ✅ | ✅ pytest | ✅ | ✅ | ⚠️ |

**Veredicto técnico:** NestJS es el único framework del ecosistema Node.js que resuelve los 5 problemas críticos del sistema (**RLS multi-tenant + RBAC granular + WebSockets + BullMQ + OpenAPI**) de forma cohesiva y sin acoplar soluciones externas. Go sería más rápido en throughput puro pero su ecosistema para multi-tenancy con RLS y ORM tipado es inmaduro. FastAPI requeriría un proceso separado para Celery (colas) y otro para WebSockets — 3 procesos distintos vs 1 en NestJS.

### 1.2 Por qué Prisma sobre TypeORM o Drizzle

| Criterio | Prisma 5 | TypeORM 0.3 | Drizzle ORM |
|---|---|---|---|
| Tipos generados desde schema PG real | ✅ Introspección automática | ⚠️ Decoradores manuales | ✅ |
| Middleware para SET session variables (RLS) | ✅ `$use()` | ❌ manual | ❌ manual |
| Migraciones como código versionado | ✅ `prisma migrate` | ✅ | ✅ |
| Soporte JSONB nativo | ✅ | ⚠️ | ✅ |
| PostGIS / tipos personalizados | ✅ via `Unsupported()` | ⚠️ | ⚠️ |
| Madurez en producción multi-tenant | ✅ Vercel, Supabase, Neon | ✅ | ⚠️ Relativamente nuevo |
| Studio visual de datos | ✅ Prisma Studio | ❌ | ❌ |

**Decisión:** Prisma. El middleware `$use()` permite interceptar **cada** query y ejecutar `SET LOCAL app.current_user_id = '...'` antes de que toque la base de datos — eso es lo que activa RLS de forma transparente. Con TypeORM o Drizzle hay que hacerlo manualmente en cada repositorio.

### 1.3 Por qué Redis sobre RabbitMQ o Kafka

- **Redis (BullMQ + Socket.IO adapter + Throttling):** Un solo servicio resuelve 3 necesidades: colas de jobs, estado compartido de WebSockets entre instancias, y almacén de rate limiting. Operacionalmente simple.
- **RabbitMQ:** Mejor para fanout de mensajes entre microservicios, pero sobreingeniería para un monolito modular. Añade complejidad de operación (exchanges, bindings, dead letter queues manuales).
- **Kafka:** Para streaming de eventos a escala de millones de eventos/seg. Totalmente overkill para MVP; añadirlo en Fase 3 si se necesita análisis en tiempo real de telemetría.

---

## 2. Stack Tecnológico Completo

### 2.1 Dependencias de Producción

```json
{
  "dependencies": {
    // ── Core ──────────────────────────────────────────────
    "@nestjs/core": "^10.3.0",
    "@nestjs/common": "^10.3.0",
    "@nestjs/platform-express": "^10.3.0",

    // ── ORM ───────────────────────────────────────────────
    "@prisma/client": "^5.10.0",

    // ── Autenticación ─────────────────────────────────────
    "@nestjs/jwt": "^10.2.0",
    "@nestjs/passport": "^10.0.3",
    "passport": "^0.7.0",
    "passport-jwt": "^4.0.1",
    "bcrypt": "^5.1.1",

    // ── Validación ────────────────────────────────────────
    "class-validator": "^0.14.1",
    "class-transformer": "^0.5.1",

    // ── Configuración ─────────────────────────────────────
    "@nestjs/config": "^3.2.0",
    "joi": "^17.12.0",

    // ── Cache y Rate Limiting ─────────────────────────────
    "@nestjs/cache-manager": "^2.2.0",
    "cache-manager": "^5.4.0",
    "cache-manager-ioredis-yet": "^2.1.0",
    "@nestjs/throttler": "^5.1.1",

    // ── Colas Asíncronas ──────────────────────────────────
    "@nestjs/bullmq": "^10.1.1",
    "bullmq": "^5.4.0",
    "ioredis": "^5.3.2",

    // ── WebSockets ────────────────────────────────────────
    "@nestjs/websockets": "^10.3.0",
    "@nestjs/platform-socket.io": "^10.3.0",
    "socket.io": "^4.7.4",
    "@socket.io/redis-adapter": "^8.3.0",

    // ── HTTP Externas ─────────────────────────────────────
    "@nestjs/axios": "^3.0.2",
    "axios": "^1.6.7",

    // ── Seguridad ─────────────────────────────────────────
    "helmet": "^7.1.0",
    "express-rate-limit": "^7.2.0",

    // ── Observabilidad ────────────────────────────────────
    "pino": "^8.19.0",
    "pino-http": "^9.0.0",
    "nestjs-pino": "^4.0.0",
    "@opentelemetry/sdk-node": "^0.49.1",
    "@opentelemetry/auto-instrumentations-node": "^0.44.0",
    "@sentry/nestjs": "^8.0.0",

    // ── Health Checks ─────────────────────────────────────
    "@nestjs/terminus": "^10.2.3",

    // ── Swagger ───────────────────────────────────────────
    "@nestjs/swagger": "^7.3.0",
    "swagger-ui-express": "^5.0.0",

    // ── Resiliencia ───────────────────────────────────────
    "cockatiel": "^3.1.4",

    // ── Notificaciones ────────────────────────────────────
    "twilio": "^5.1.0",
    "resend": "^3.2.0",
    "firebase-admin": "^12.0.0",

    // ── Utilidades ────────────────────────────────────────
    "uuid": "^9.0.1",
    "date-fns": "^3.3.1",
    "date-fns-tz": "^3.1.3"
  }
}
```

### 2.2 Dependencias de Desarrollo

```json
{
  "devDependencies": {
    "prisma": "^5.10.0",
    "typescript": "^5.3.3",
    "ts-node": "^10.9.2",
    "@types/node": "^20.11.5",
    "@types/bcrypt": "^5.0.2",
    "@types/passport-jwt": "^4.0.1",
    "@types/uuid": "^9.0.8",
    "jest": "^29.7.0",
    "ts-jest": "^29.1.2",
    "@nestjs/testing": "^10.3.0",
    "supertest": "^6.3.4",
    "testcontainers": "^10.7.2",
    "@testcontainers/postgresql": "^10.7.2",
    "eslint": "^8.57.0",
    "@typescript-eslint/eslint-plugin": "^7.0.2",
    "@typescript-eslint/parser": "^7.0.2",
    "prettier": "^3.2.4"
  }
}
```

### 2.3 Versiones de Infraestructura

```
Node.js:        22 LTS  (soporte hasta 2027-04-30)
PostgreSQL:     16.2    (ya configurado con 58 tablas, RLS, PostGIS)
PostGIS:        3.4     (búsqueda geoespacial, índices GiST)
Redis:          7.2     (colas BullMQ, Socket.IO adapter, throttling, caché)
PgBouncer:      1.22    (pool transaction-mode — multiplexing conexiones PG)
Docker:         26.x
Docker Compose: 2.24.x
```

---

## 3. Arquitectura de Capas

```
┌─────────────────────────────────────────────────────────┐
│                    CAPA DE PRESENTACIÓN                  │
│  HTTP Controllers + WebSocket Gateways + Swagger UI      │
│  Entrada: DTOs validados | Salida: ResponseDto tipados   │
└──────────────────────────┬──────────────────────────────┘
                           │ Guards (JWT + Roles + Plan)
                           │ Interceptors (RLS + Logging)
                           │ Pipes (ValidationPipe)
                           │ Filters (HttpExceptionFilter)
┌──────────────────────────▼──────────────────────────────┐
│                    CAPA DE APLICACIÓN                    │
│  Services — Orquesta casos de uso                        │
│  Coordina: transacciones, eventos, workers               │
│  NO contiene lógica SQL directa                          │
└──────────────────────────┬──────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────┐
│                    CAPA DE DOMINIO                       │
│  Entidades Prisma tipadas | Reglas de negocio puras      │
│  Tipos: ReservaConflicto, SlotDisponible, EventoOutbox   │
└──────────────────────────┬──────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────┐
│                 CAPA DE INFRAESTRUCTURA                  │
│  PrismaService (RLS middleware)                          │
│  RedisService (caché + BullMQ queues)                    │
│  TwilioService | FCMService | ResendService              │
│  OutboxWorker | PagoWorker | NotificacionWorker          │
└─────────────────────────────────────────────────────────┘
```

**Reglas de dependencia (Dependency Rule):**
- Las capas internas nunca importan de las externas.
- Los Services dependen de abstracciones (interfaces), no de implementaciones concretas.
- Los Workers son consumidores de colas, nunca llaman directamente a Controllers.

---

## 4. Estructura de Directorios

```
backend/
│
├── src/
│   │
│   ├── main.ts                          # Bootstrap: Helmet, CORS, ValidationPipe, Swagger, shutdown hooks
│   ├── app.module.ts                    # Root module: importa Config, Prisma, Redis, BullMQ, todos los módulos
│   │
│   ├── common/                          # ── TRANSVERSAL — no depende de ningún módulo de negocio ──
│   │   │
│   │   ├── decorators/
│   │   │   ├── roles.decorator.ts       # @Roles('DUENO', 'ADMIN') — metadata para RolesGuard
│   │   │   ├── permisos.decorator.ts    # @Permisos('COLAS_CREAR_TICKET') — permiso granular
│   │   │   ├── public.decorator.ts      # @Public() — bypass JwtAuthGuard en endpoints públicos
│   │   │   └── current-user.decorator.ts # @CurrentUser() — inyecta JwtPayload en parámetro
│   │   │
│   │   ├── guards/
│   │   │   ├── jwt-auth.guard.ts        # Verifica Bearer token + revocación en Redis (blacklist:jwt:<jti>)
│   │   │   ├── roles.guard.ts           # Lee metadata @Roles() → compara con jwt.rol
│   │   │   ├── permisos.guard.ts        # Lee metadata @Permisos() → verifica en tabla rol_permisos (cacheado)
│   │   │   └── suscripcion.guard.ts     # Verifica que el plan activo permita la operación (ej: cuota sucursales)
│   │   │
│   │   ├── interceptors/
│   │   │   ├── rls.interceptor.ts       # CRÍTICO: ejecuta prisma.$executeRaw(SET LOCAL app.current_user_id)
│   │   │   │                            # antes de cada request autenticado → activa RLS en PG
│   │   │   ├── tenant.interceptor.ts    # Valida X-Business-Id header contra miembros_negocio → 403 si no pertenece
│   │   │   ├── transform.interceptor.ts # Envuelve respuestas en { exito: true, datos: T, meta: {...} }
│   │   │   └── logging.interceptor.ts   # Log estructurado Pino: método, ruta, userId, tenantId, latencia ms
│   │   │
│   │   ├── filters/
│   │   │   ├── http-exception.filter.ts # Formato RFC 7807: { exito, codigo, error_tipo, mensaje, detalles[] }
│   │   │   └── prisma-exception.filter.ts # Mapea PrismaClientKnownRequestError a HTTP (P2002→409, P2025→404)
│   │   │
│   │   ├── pipes/
│   │   │   ├── validation.pipe.ts       # Extiende ValidationPipe: whitelist+forbidNonWhitelisted+transform
│   │   │   └── parse-uuid.pipe.ts       # Valida que params UUID sean válidos antes de llegar al controller
│   │   │
│   │   ├── middleware/
│   │   │   └── idempotency.middleware.ts # Lee Idempotency-Key header → busca en claves_idempotencia → 
│   │   │                                # si existe retorna respuesta cacheada sin ejecutar el handler
│   │   │
│   │   ├── prisma/
│   │   │   ├── prisma.service.ts        # Extiende PrismaClient: $use() middleware RLS + onModuleInit/Destroy
│   │   │   └── prisma.module.ts         # @Global() — disponible en todos los módulos sin re-importar
│   │   │
│   │   └── types/
│   │       ├── jwt-payload.interface.ts # { sub: string, negocio_id: string, rol: Rol, tipo: TipoUsuario, jti: string }
│   │       ├── pagination.dto.ts        # CursorPaginationDto, PaginatedResponseDto<T>
│   │       └── response.dto.ts          # ApiResponseDto<T>, ApiErrorDto
│   │
│   ├── config/                          # ── CONFIGURACIÓN Y VALIDACIÓN DE ENV ──
│   │   ├── app.config.ts                # PORT, NODE_ENV, API_VERSION, ALLOWED_ORIGINS[]
│   │   ├── database.config.ts           # DATABASE_URL, POOL_MIN, POOL_MAX, LOG_LEVEL_PRISMA
│   │   ├── jwt.config.ts                # ACCESS_SECRET, REFRESH_SECRET, ACCESS_TTL, REFRESH_TTL
│   │   ├── redis.config.ts              # REDIS_URL, REDIS_TTL_SESION, REDIS_TTL_CATALOGO
│   │   ├── twilio.config.ts             # ACCOUNT_SID, AUTH_TOKEN, FROM_NUMBER
│   │   ├── firebase.config.ts           # PROJECT_ID, PRIVATE_KEY, CLIENT_EMAIL
│   │   ├── resend.config.ts             # RESEND_API_KEY, FROM_EMAIL
│   │   ├── sentry.config.ts             # SENTRY_DSN, ENVIRONMENT, RELEASE
│   │   └── config.validation.ts         # Schema Joi completo — falla en arranque si var ausente/inválida
│   │
│   ├── auth/                            # ── MÓDULO 1: AUTENTICACIÓN Y SESIONES ──
│   │   ├── auth.module.ts
│   │   ├── auth.controller.ts           # POST /login, /registro-cliente, /refresh, /logout, /olvide-clave
│   │   │                                # GET /ws-ticket (ticket efímero para handshake WebSocket)
│   │   ├── auth.service.ts              # login(), refresh(), logout(), revocarToken(), generarWsTicket()
│   │   ├── password-recovery.service.ts # solicitarRecuperacion(), restablecerClave(), validarToken()
│   │   ├── strategies/
│   │   │   ├── jwt.strategy.ts          # ExtractJwt.fromAuthHeaderAsBearerToken() + RS256
│   │   │   │                            # valida blacklist Redis antes de retornar payload
│   │   │   └── jwt-refresh.strategy.ts  # Lee refresh_token de cookie HttpOnly → valida en sesiones_activas
│   │   └── dto/
│   │       ├── login.dto.ts             # @IsEmail, @IsStrongPassword
│   │       ├── registro-cliente.dto.ts  # nombre_completo, telefono, correo, clave
│   │       ├── refresh-token.dto.ts
│   │       ├── olvide-clave.dto.ts
│   │       └── restablecer-clave.dto.ts
│   │
│   ├── geo/                             # ── MÓDULO 2: GEOESPACIAL Y CATÁLOGOS ──
│   │   ├── geo.module.ts
│   │   ├── geo.controller.ts            # GET /paises, /departamentos, /ciudades (cacheados en Redis 1h)
│   │   ├── establecimientos-busqueda.controller.ts # GET /establecimientos/cercanos, /buscar, /:id
│   │   └── geo.service.ts               # ejecuta buscar_establecimientos_cercanos() PostGIS
│   │
│   ├── negocios/                        # ── MÓDULO 3: TENANT CORE ──
│   │   ├── negocios.module.ts
│   │   ├── negocios.controller.ts       # GET/PUT /negocios/mi-negocio
│   │   ├── establecimientos.controller.ts # CRUD sucursales + fotos + feriados
│   │   ├── negocios.service.ts
│   │   ├── establecimientos.service.ts
│   │   └── dto/
│   │       ├── update-negocio.dto.ts
│   │       ├── create-establecimiento.dto.ts
│   │       └── update-establecimiento.dto.ts
│   │
│   ├── clientes/                        # ── MÓDULO 4: PERFIL Y FIDELIZACIÓN ──
│   │   ├── clientes.module.ts
│   │   ├── clientes.controller.ts       # GET/PUT /clientes/me + favoritos + historial
│   │   ├── clientes.service.ts
│   │   ├── fidelizacion.service.ts      # Consulta cupones, valida elegibilidad, calcula siguiente corte
│   │   └── dto/
│   │
│   ├── colas/                           # ── MÓDULO 5: COLA EN TIEMPO REAL (CORE) ──
│   │   ├── colas.module.ts
│   │   ├── colas.controller.ts          # POST /tickets, GET posicion, POST llamar/iniciar/completar/etc.
│   │   ├── colas.service.ts             # Orquesta adquisición de lock + inserción + emisión outbox
│   │   ├── disponibilidad-cola.service.ts # Calcula posición y ETA en tiempo real desde Redis
│   │   ├── lock.service.ts              # pg_try_advisory_lock — evita doble asignación de turno
│   │   └── dto/
│   │       ├── crear-ticket.dto.ts      # @IsUUID establecimiento_id, servicios[], empleado_id?
│   │       └── transferir-ticket.dto.ts
│   │
│   ├── citas/                           # ── MÓDULO 6: CITAS PROGRAMADAS ──
│   │   ├── citas.module.ts
│   │   ├── citas.controller.ts          # POST /citas, GET disponibilidad, PUT reprogramar
│   │   ├── citas.service.ts
│   │   ├── disponibilidad-citas.service.ts # Calcula huecos libres en agenda excluyendo EXCLUDE USING gist
│   │   └── dto/
│   │
│   ├── servicios/                       # ── MÓDULO 7: CATÁLOGO DE SERVICIOS ──
│   │   ├── servicios.module.ts
│   │   ├── servicios.controller.ts      # CRUD servicios + categorias + overrides por sucursal/empleado
│   │   ├── servicios.service.ts
│   │   └── dto/
│   │
│   ├── empleados/                       # ── MÓDULO 8: PERSONAL, HORARIOS Y AUSENCIAS ──
│   │   ├── empleados.module.ts
│   │   ├── empleados.controller.ts      # CRUD empleados + horarios semanales + ausencias + feriados
│   │   ├── empleados.service.ts
│   │   ├── horarios.service.ts          # Gestión de bloques horarios partidos (almuerzo, jornada doble)
│   │   └── dto/
│   │
│   ├── inventario/                      # ── MÓDULO 9: PRODUCTOS, STOCK Y PROVEEDORES ──
│   │   ├── inventario.module.ts
│   │   ├── productos.controller.ts      # CRUD productos + categorias + ajustes + kárdex
│   │   ├── compras.controller.ts        # Registro de compras a proveedores
│   │   ├── proveedores.controller.ts
│   │   ├── inventario.service.ts        # trg_incrementar_inventario_compra es automático
│   │   └── dto/
│   │
│   ├── ventas/                          # ── MÓDULO 10: POS, CAJA Y VENTAS ──
│   │   ├── ventas.module.ts
│   │   ├── caja.controller.ts           # Apertura/cierre turnos de caja + arqueo
│   │   ├── ordenes.controller.ts        # POST /ventas/ordenes (Idempotency-Key) + pagos + anulación
│   │   ├── ventas.service.ts
│   │   ├── caja.service.ts
│   │   └── dto/
│   │
│   ├── comisiones/                      # ── MÓDULO 11: COMISIONES Y LIQUIDACIONES ──
│   │   ├── comisiones.module.ts
│   │   ├── comisiones.controller.ts     # GET resumen + POST liquidaciones + comprobante PDF
│   │   ├── comisiones.service.ts        # Calcula sobre ordenes_venta → comisiones_generadas
│   │   └── dto/
│   │
│   ├── fidelidad/                       # ── MÓDULO 12: PROGRAMA DE FIDELIDAD ──
│   │   ├── fidelidad.module.ts
│   │   ├── fidelidad.controller.ts      # GET/POST reglas + validar cupón + reembolsos SaaS
│   │   ├── fidelidad.service.ts         # Motor: 15 cortes → cupón 100% — disparado por trigger PG
│   │   └── dto/
│   │
│   ├── social/                          # ── MÓDULO 13: FEED SOCIAL TIPO TIKTOK ──
│   │   ├── social.module.ts
│   │   ├── social.controller.ts         # Feed + publicaciones + reacciones + comentarios + calificaciones
│   │   ├── social.service.ts
│   │   ├── storage.service.ts           # Genera Presigned URLs S3/Cloudflare R2 (TTL 5min, 50MB máx)
│   │   └── dto/
│   │
│   ├── notificaciones/                  # ── MÓDULO 14: NOTIFICACIONES MULTICANAL ──
│   │   ├── notificaciones.module.ts
│   │   ├── notificaciones.controller.ts # GET buzón + PUT marcar-leida + POST difusión
│   │   ├── notificaciones.gateway.ts    # Socket.IO: rooms por negocio_id, auth en handshake
│   │   ├── notificaciones.service.ts    # Encola en BullMQ + escribe en tabla notificaciones
│   │   └── dto/
│   │
│   ├── suscripciones/                   # ── MÓDULO 15: SAAS Y PLANES ──
│   │   ├── suscripciones.module.ts
│   │   ├── suscripciones.controller.ts  # GET planes + mi-suscripcion + webhook-pago
│   │   ├── suscripciones.service.ts     # Lógica de upgrade/downgrade y facturación
│   │   └── dto/
│   │
│   ├── reportes/                        # ── MÓDULO 16: ANALYTICS Y REPORTES ──
│   │   ├── reportes.module.ts
│   │   ├── reportes.controller.ts       # GET ingresos, duracion-servicios, ocupacion, comisiones
│   │   └── reportes.service.ts          # Queries PG con GROUP BY + window functions
│   │
│   ├── rbac/                            # ── MÓDULO 17: ROLES, PERMISOS Y MIEMBROS ──
│   │   ├── rbac.module.ts
│   │   ├── rbac.controller.ts           # GET/POST roles + permisos + miembros_negocio
│   │   └── rbac.service.ts              # Cacha permisos por rol en Redis (TTL 5min)
│   │
│   ├── superadmin/                      # ── MÓDULO 18: PANEL SUPERADMIN ──
│   │   ├── superadmin.module.ts
│   │   ├── superadmin.controller.ts     # GET negocios + PATCH suscripciones + reembolsos
│   │   └── superadmin.service.ts        # Solo accesible con rol SUPERADMIN (UUID especial)
│   │
│   ├── auditoria/                       # ── MÓDULO 19: AUDITORÍA Y LOGS ──
│   │   ├── auditoria.module.ts
│   │   ├── auditoria.controller.ts      # GET /auditoria/logs?tabla&usuario&desde&hasta
│   │   └── auditoria.service.ts         # Lee auditoria_logs con diff JSONB (antes/despues)
│   │
│   └── workers/                         # ── WORKERS BULLMQ (procesos separados) ──
│       ├── workers.module.ts            # RegisteredWorkers: arranca en proceso separado
│       ├── notificacion.worker.ts       # Cola: notificaciones.{sms,email,push} → Twilio/FCM/Resend
│       ├── pago.worker.ts               # Cola: pagos.comision → genera comisiones_generadas
│       ├── outbox.worker.ts             # Cola: outbox.eventos → polling eventos_outbox → Redis Pub/Sub
│       ├── reporte.worker.ts            # Cron: 1ro de mes → genera reportes mensuales
│       └── limpieza.worker.ts           # Cron: 02:00 La Paz → limpia sesiones_activas expiradas
│
├── prisma/
│   ├── schema.prisma                    # Generado via: prisma db pull (introspección desde 00-schema.sql)
│   └── migrations/
│       ├── migration_lock.toml
│       └── 20260101000000_baseline/
│           └── migration.sql            # El 00-schema.sql existente como baseline V1
│
├── test/
│   ├── setup.ts                         # Arranca TestContainers PG + Redis antes de todos los tests
│   ├── teardown.ts                      # Destruye contenedores al finalizar
│   ├── unit/
│   │   ├── auth/
│   │   │   └── auth.service.spec.ts
│   │   ├── colas/
│   │   │   └── lock.service.spec.ts
│   │   └── reservas/
│   │       └── disponibilidad.service.spec.ts
│   ├── integration/
│   │   ├── auth.integration.spec.ts     # Login real → PG real → Redis real
│   │   ├── colas.integration.spec.ts    # Ticket → lock → RLS → outbox — todo en transacción real
│   │   └── rls.integration.spec.ts      # Verifica que tenant A no puede leer datos de tenant B
│   └── e2e/
│       ├── auth.e2e-spec.ts
│       ├── colas.e2e-spec.ts
│       └── ventas.e2e-spec.ts
│
├── .env                                 # NUNCA en git — generado localmente
├── .env.example                         # En git — valores vacíos con comentarios
├── .env.test                            # Variables para Testcontainers
├── .gitignore
├── .eslintrc.js
├── .prettierrc
├── Dockerfile                           # Multi-stage: builder Alpine + runner Alpine
├── docker-compose.override.yml          # Extiende el compose raíz — añade servicio api + pgbouncer
├── nest-cli.json
├── package.json
├── tsconfig.json                        # strict: true, paths: { "@common/*": ["src/common/*"] }
└── tsconfig.build.json                  # Excluye test/ del build de producción
```

---

## 5. Módulos del Sistema

### 5.1 Contrato de cada módulo

Cada módulo NestJS debe cumplir:
- **Un solo Controller** por recurso REST (no mezclar `/colas` con `/ventas` en el mismo controller).
- **Servicios sin dependencias circulares** — si A necesita B y B necesita A, extraer la lógica compartida a un tercer servicio en `common/`.
- **DTOs validados** con `class-validator` — sin `any`, sin casting manual.
- **Respuestas tipadas** con `ApiResponseDto<T>` — el `TransformInterceptor` lo envuelve automáticamente.

### 5.2 Flujo de una Request HTTP completa

```
Request: POST /api/v1/colas/tickets
Headers: Authorization: Bearer <JWT>, X-Business-Id: <UUID>, Idempotency-Key: <UUID>

1. IdempotencyMiddleware      → busca Idempotency-Key en claves_idempotencia → si existe, retorna cached response
2. JwtAuthGuard               → verifica firma JWT (RS256) + revocación en Redis blacklist:jwt:<jti>
3. TenantInterceptor          → valida X-Business-Id en miembros_negocio → 403 si no pertenece
4. RlsInterceptor             → prisma.$executeRaw(`SET LOCAL app.current_user_id = '${userId}'`)
5. RolesGuard                 → lee @Roles('CAJERO', 'CLIENTE') → compara con jwt.rol
6. PermisosGuard              → lee @Permisos('COLAS_CREAR_TICKET') → verifica en rol_permisos (Redis cache 5min)
7. SuscripcionGuard           → verifica que plan activo permite la operación
8. ValidationPipe             → valida CrearTicketDto → 400 si falla
9. ColasController.crearTicket() → llama ColasService
10. ColasService               → adquiere pg_advisory_lock → INSERT ticket_cola → emite OutboxEvent → COMMIT
11. TransformInterceptor       → envuelve respuesta en { exito: true, datos: ticket, meta: {...} }
12. LoggingInterceptor         → log Pino: { method, path, userId, tenantId, statusCode, latencyMs }
```

---

## 6. Multi-Tenancy

### 6.1 Estrategia: RLS por Fila en PostgreSQL

No se usa schema-per-tenant (demasiado costo operativo con 1000+ negocios). Toda la data convive en el mismo schema `public`, y PostgreSQL filtra por fila usando la variable de sesión `app.current_user_id`.

### 6.2 PrismaService con Middleware RLS

```typescript
// src/common/prisma/prisma.service.ts
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(private config: ConfigService) {
    super({
      datasources: { db: { url: config.get('DATABASE_URL') } },
      log: config.get('NODE_ENV') === 'development'
        ? ['query', 'warn', 'error']
        : ['warn', 'error'],
    });

    // Middleware RLS — se ejecuta ANTES de cada query
    this.$use(async (params, next) => {
      const userId = AsyncLocalStorage.getStore()?.userId;
      if (userId) {
        // SET LOCAL se revierte automáticamente al final de la transacción
        await this.$executeRawUnsafe(`SET LOCAL app.current_user_id = '${userId}'`);
      }
      return next(params);
    });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
```

### 6.3 RlsInterceptor — Propaga el userId al AsyncLocalStorage

```typescript
// src/common/interceptors/rls.interceptor.ts
@Injectable()
export class RlsInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const userId = request.user?.sub; // del JWT
    
    return new Observable((subscriber) => {
      AsyncLocalStorage.run({ userId }, () => {
        next.handle().subscribe(subscriber);
      });
    });
  }
}
```

### 6.4 TenantInterceptor — Valida X-Business-Id

```typescript
// src/common/interceptors/tenant.interceptor.ts
@Injectable()
export class TenantInterceptor implements NestInterceptor {
  constructor(private prisma: PrismaService) {}

  async intercept(context: ExecutionContext, next: CallHandler) {
    const request = context.switchToHttp().getRequest();
    const userId = request.user?.sub;
    const negocioId = request.headers['x-business-id'];

    if (!negocioId) return next.handle(); // endpoints sin tenant (geo, auth público)

    const membresía = await this.prisma.miembros_negocio.findFirst({
      where: { usuario_id: userId, negocio_id: negocioId, esta_activo: true },
      select: { id: true, rol: true },
    });

    if (!membresía) throw new ForbiddenException('FORBIDDEN_TENANT_ACCESS');

    request.negocioId = negocioId;
    request.rolNegocio = membresía.rol;
    return next.handle();
  }
}
```

---

## 7. Autenticación y Autorización

### 7.1 Payload del JWT

```typescript
interface JwtPayload {
  sub: string;          // usuario_id (UUID)
  negocio_id: string;  // tenant activo
  rol: 'DUENO' | 'ADMIN' | 'ENCARGADO_SUCURSAL' | 'CAJERO' | 'EMPLEADO' | 'CONTADOR' | 'SUPERADMIN';
  tipo: 'CLIENTE' | 'EMPLEADO' | 'SUPERADMIN';
  jti: string;          // JWT ID único — para revocación individual
  iat: number;
  exp: number;          // iat + 900 (15 minutos)
}
```

### 7.2 Flujo Login Completo

```
1. POST /auth/login { correo, clave }
2. → bcrypt.compare(clave, usuarios.clave_hash) — cost factor 12
3. → si falla: incrementar redis:brute:<ip>:<correo> → si >=5 → 429 + bloqueo 15min
4. → generar access_token (RS256, TTL 15min) con jti = crypto.randomUUID()
5. → generar refresh_token (RS256, TTL 7d) + guardar en sesiones_activas
   { usuario_id, jti_refresh, device_fingerprint, expira_en, ip_origen, user_agent }
6. → retornar access_token en body + refresh_token en cookie HttpOnly SameSite=Strict Secure
```

### 7.3 Revocación de Token (Logout)

```typescript
async logout(userId: string, jti: string, ttlRestante: number) {
  // 1. Blacklist en Redis — TTL igual al tiempo restante del token
  await this.redis.set(`blacklist:jwt:${jti}`, 'revoked', 'EX', ttlRestante);
  // 2. Eliminar sesión activa
  await this.prisma.sesiones_activas.updateMany({
    where: { usuario_id: userId, jti_access: jti },
    data: { revocada_en: new Date() },
  });
}
```

### 7.4 RBAC — Los 59 Permisos Granulares

Los permisos están en `rol_permisos`. El `PermisosGuard` los cachea en Redis por rol:

```typescript
// Cache key: permisos:rol:<rolId> → Set<string> de códigos de permiso — TTL 5min
// Se invalida automáticamente si un DUENO modifica permisos de un rol (evento BullMQ)
```

```typescript
// Uso en controller:
@Post('tickets')
@Roles('CAJERO', 'CLIENTE')
@Permisos('COLAS_CREAR_TICKET')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard, PermisosGuard)
crearTicket(@Body() dto: CrearTicketDto, @CurrentUser() user: JwtPayload) { ... }
```

---

## 8. Motor de Reservas y Cola

### 8.1 El Problema de Concurrencia

En una barbería con 10 barberos y 500 clientes conectados simultáneamente, dos clientes pueden intentar tomar el último turno disponible del mismo barbero al mismo tiempo. Sin locks, ambos pasan la validación y se crean 2 tickets para 1 slot.

### 8.2 Solución: Advisory Locks de PostgreSQL

```sql
-- Lock por empleado_id — atómico, no bloquea otras filas de la tabla
-- pg_try_advisory_lock retorna false si ya está tomado (no espera)
SELECT pg_try_advisory_xact_lock(hashtext('cola:empleado:' || $1::text));
```

```typescript
// src/colas/lock.service.ts
async adquirirLockEmpleado(empleadoId: string, prisma: PrismaClient): Promise<boolean> {
  const result = await prisma.$queryRaw<[{pg_try_advisory_xact_lock: boolean}]>`
    SELECT pg_try_advisory_xact_lock(hashtext(${'cola:empleado:' + empleadoId}))
  `;
  return result[0].pg_try_advisory_xact_lock;
}
```

```typescript
// src/colas/colas.service.ts
async crearTicket(dto: CrearTicketDto, userId: string): Promise<tickets_cola> {
  return this.prisma.$transaction(async (tx) => {
    // 1. Adquirir lock — si falla, 409 inmediato
    const lockOk = await this.lock.adquirirLockEmpleado(dto.empleado_id, tx);
    if (!lockOk) throw new ConflictException('EMPLEADO_OCUPADO_CONCURRENTEMENTE');

    // 2. Validar disponibilidad real (horario + ausencias + tickets activos)
    const posicion = await this.calcularPosicion(dto.establecimiento_id, dto.empleado_id, tx);

    // 3. Insertar ticket en la misma transacción
    const ticket = await tx.tickets_cola.create({ data: { ... } });

    // 4. Escribir en outbox (mismo commit → at-least-once garantizado)
    await tx.eventos_outbox.create({
      data: {
        tipo_evento: 'TICKET_CREADO',
        payload: JSON.stringify({ ticket_id: ticket.id, establecimiento_id: dto.establecimiento_id }),
        procesado: false,
      },
    });

    return ticket;
    // Lock se libera automáticamente al finalizar la transacción
  });
}
```

### 8.3 Transferencia de Ticket — Lock Ordenado (Deadlock Prevention)

```typescript
// Siempre adquirir locks en orden ascendente de empleado_id para evitar deadlocks
const [lockA, lockB] = [empIdOrigen, empIdDestino].sort();
await this.lock.adquirirLockEmpleado(lockA, tx);
await this.lock.adquirirLockEmpleado(lockB, tx);
```

---

## 9. Sistema de Colas Asíncronas

### 9.1 Definición de Colas

```typescript
// src/app.module.ts
BullModule.forRootAsync({
  useFactory: (config: ConfigService) => ({
    connection: { url: config.get('REDIS_URL') },
    defaultJobOptions: {
      removeOnComplete: 100,  // mantener últimos 100 jobs completados en Redis
      removeOnFail: 500,      // mantener últimos 500 fallidos para diagnóstico
      attempts: 3,
      backoff: { type: 'exponential', delay: 1000 },  // 1s, 2s, 4s
    },
  }),
  inject: [ConfigService],
}),
BullModule.registerQueue(
  { name: 'notificaciones.sms' },
  { name: 'notificaciones.email' },
  { name: 'notificaciones.push' },
  { name: 'pagos.comision' },
  { name: 'reportes.mensual' },
  { name: 'outbox.eventos' },
  { name: 'limpieza.sesiones' },
),
```

### 9.2 Tabla de Colas con Configuración Completa

| Cola | Concurrencia | Intentos | Backoff | Trigger | Worker |
|---|---|---|---|---|---|
| `notificaciones.sms` | 5 | 3 | Exponencial 1s | Evento outbox TICKET_LLAMADO | NotificacionWorker |
| `notificaciones.email` | 10 | 3 | Exponencial 2s | Recordatorio 24h antes (cron) | NotificacionWorker |
| `notificaciones.push` | 20 | 3 | Fijo 500ms | Evento outbox TICKET_LLAMADO | NotificacionWorker |
| `pagos.comision` | 5 | 5 | Exponencial 2s | POST /ventas/ordenes completado | PagoWorker |
| `reportes.mensual` | 1 | 1 | Ninguno | Cron 0 2 1 * * (1ro de mes 02:00 La Paz) | ReporteWorker |
| `outbox.eventos` | 3 | 10 | Exponencial 500ms | Polling `eventos_outbox` cada 5s | OutboxWorker |
| `limpieza.sesiones` | 1 | 1 | Ninguno | Cron 0 2 * * * (02:00 La Paz diario) | LimpiezaWorker |

### 9.3 OutboxWorker — At-Least-Once Delivery

```typescript
// src/workers/outbox.worker.ts
@Processor('outbox.eventos')
export class OutboxWorker extends WorkerHost {
  async process(job: Job<{ evento_id: string }>) {
    const evento = await this.prisma.eventos_outbox.findUnique({
      where: { id: job.data.evento_id, procesado: false },
    });
    if (!evento) return; // ya procesado (idempotente)

    // Dispatch al Redis Pub/Sub → Socket.IO gateway lo recibe y emite a rooms
    await this.redis.publish(
      `negocio:${evento.negocio_id}:eventos`,
      JSON.stringify({ tipo: evento.tipo_evento, payload: evento.payload }),
    );

    await this.prisma.eventos_outbox.update({
      where: { id: evento.id },
      data: { procesado: true, procesado_en: new Date() },
    });
  }
}
```

---

## 10. WebSockets

### 10.1 Gateway con Autenticación y Rooms por Tenant

```typescript
// src/notificaciones/notificaciones.gateway.ts
@WebSocketGateway({ cors: { origin: process.env.ALLOWED_ORIGINS?.split(',') } })
export class NotificacionesGateway {
  @WebSocketServer() server: Server;

  async handleConnection(socket: Socket) {
    // Opción A: ticket efímero (GET /auth/ws-ticket → Redis TTL 30s)
    const ticket = socket.handshake.auth.ticket;
    const userId = await this.redis.get(`ws_ticket:${ticket}`);

    // Opción B: JWT directo en handshake
    if (!userId) {
      const jwt = socket.handshake.auth.token;
      const payload = this.jwtService.verify(jwt);
      socket.data.userId = payload.sub;
      socket.data.negocioId = payload.negocio_id;
    }

    if (!socket.data.userId) {
      socket.disconnect(true); // rechazar conexión anónima
      return;
    }

    // Unirse a la room del negocio — aislamiento de tenants en tiempo real
    await socket.join(`negocio:${socket.data.negocioId}`);
  }

  // Emitir evento a todos los conectados del negocio
  emitirAlNegocio(negocioId: string, evento: string, data: unknown) {
    this.server.to(`negocio:${negocioId}`).emit(evento, data);
  }
}
```

### 10.2 Redis Adapter — Escala Horizontal

```typescript
// src/main.ts
const ioAdapter = new RedisIoAdapter(app);
await ioAdapter.connectToRedis(configService.get('REDIS_URL'));
app.useWebSocketAdapter(ioAdapter);
```

Con el Redis Adapter, si hay 10 instancias del backend en K8s, cuando el cliente A está conectado a la instancia 3 y el cajero en la instancia 7 marca un ticket como LLAMADO, el evento llega al cliente A igualmente a través del canal Redis Pub/Sub compartido.

### 10.3 Eventos WebSocket del Sistema

| Evento | Room destino | Descripción |
|---|---|---|
| `ticket.creado` | `negocio:<id>` | Nuevo turno en la cola |
| `ticket.llamado` | `negocio:<id>` + usuario específico | El barbero llama al cliente |
| `ticket.iniciado` | `negocio:<id>` | Comienza la atención |
| `ticket.completado` | `negocio:<id>` | Fin del corte — ETA se recalcula |
| `ticket.cancelado` | `negocio:<id>` | Turno cancelado — compactación de cola |
| `cola.posicion` | usuario específico | Actualización de posición en tiempo real |
| `pago.confirmado` | `negocio:<id>` | Pago procesado en POS |
| `notificacion.nueva` | usuario específico | Alerta push in-app |

---

## 11. Estrategia de Caché

### 11.1 Namespaces Redis y TTLs

| Namespace Redis | Dato | TTL | Invalidación |
|---|---|---|---|
| `session:<userId>` | Datos de sesión activa | 7d | Logout explícito |
| `blacklist:jwt:<jti>` | Token revocado | Tiempo restante del token | Automático (TTL) |
| `brute:<ip>:<correo>` | Contador intentos login | 15min | Automático (TTL) |
| `ws_ticket:<uuid>` | Ticket efímero WebSocket | 30s | Automático (TTL) |
| `permisos:rol:<rolId>` | Set de permisos del rol | 5min | PUT /roles/:id/permisos |
| `catalogo:geo:paises` | Lista de países activos | 1h | POST/PUT /superadmin/geo |
| `catalogo:planes` | Planes SaaS disponibles | 1h | PUT /superadmin/saas/planes |
| `cola:posicion:<ticketId>` | Posición en cola + ETA | 30s | Cualquier cambio de estado |
| `rate:<userId>` | Contador rate limiting | 1min | Automático (TTL) |

### 11.2 Regla de Oro

> **Nunca cachear datos que afecten disponibilidad de tickets o reservas.**
> Un slot cacheado 30 segundos puede causar doble reserva en barberías concurridas. Los datos de disponibilidad se calculan siempre desde PostgreSQL con lock advisory.

---

## 12. Resiliencia

### 12.1 Patrón Outbox — At-Least-Once Delivery

```
Problema: Si el servicio muere después del COMMIT pero antes de enviar el SMS, el cliente nunca recibe la notificación.

Solución Outbox:
1. En la MISMA transacción PG: INSERT INTO eventos_outbox (tipo, payload, procesado=false)
2. OutboxWorker (proceso separado) hace polling cada 5s: SELECT * FROM eventos_outbox WHERE procesado = false
3. Para cada evento: publica en Redis Pub/Sub
4. Marca procesado = true

Garantía: Si el worker muere, al reiniciar retoma el polling. El evento NO se pierde porque está en PG.
El procesamiento es idempotente: se verifica procesado = false antes de publicar.
```

### 12.2 Idempotencia — Cabecera `Idempotency-Key`

Obligatorio en: `POST /colas/tickets`, `POST /ventas/ordenes`, `POST /caja/apertura`.

```typescript
// src/common/middleware/idempotency.middleware.ts
async use(req: Request, res: Response, next: NextFunction) {
  const key = req.headers['idempotency-key'];
  if (!key) {
    if (this.esEndpointCritico(req.path)) throw new BadRequestException('IDEMPOTENCY_KEY_REQUERIDA');
    return next();
  }

  const cached = await this.prisma.claves_idempotencia.findUnique({
    where: { clave: key as string },
    select: { respuesta_http: true, estado_http: true },
  });

  if (cached) {
    res.status(cached.estado_http).json(cached.respuesta_http);
    return; // no ejecuta el handler
  }

  // Interceptar la respuesta para guardarla
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    this.prisma.claves_idempotencia.create({
      data: { clave: key as string, respuesta_http: body, estado_http: res.statusCode },
    }).catch(() => {}); // no bloquear la respuesta si falla el guardado
    return originalJson(body);
  };

  next();
}
```

### 12.3 Circuit Breaker — Servicios Externos

```typescript
// src/notificaciones/notificaciones.service.ts
import { ConsecutiveBreaker, retry, circuitBreaker, handleAll } from 'cockatiel';

const policy = circuitBreaker(
  retry(handleAll, { maxAttempts: 3, backoff: new ExponentialBackoff() }),
  { breaker: new ConsecutiveBreaker(5) } // abre el circuito tras 5 fallos consecutivos
);

async enviarSMS(to: string, body: string) {
  await policy.execute(() => this.twilio.messages.create({ to, from: this.fromNumber, body }));
}
```

### 12.4 Graceful Shutdown

```typescript
// src/main.ts
app.enableShutdownHooks(); // NestJS llama onModuleDestroy() en cada provider

// PrismaService.onModuleDestroy() → await this.$disconnect()
// BullMQ workers → await queue.close()
// Socket.IO → server.close()
// En producción: SIGTERM → K8s da 30s para drenar conexiones activas
```

---

## 13. Base de Datos

### 13.1 Configuración de Prisma con PgBouncer

```env
# PgBouncer en modo transaction — Prisma requiere pgbouncer=true para preparar statements correctamente
DATABASE_URL="postgresql://postgres:pass@pgbouncer:5432/peluquerias_saas?pgbouncer=true&connection_limit=10&pool_timeout=10"
```

```prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
  // Desactiva prepared statements — incompatibles con PgBouncer transaction mode
  previewFeatures = ["tracing"]
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DATABASE_DIRECT_URL") // conexión directa para migraciones (bypasa PgBouncer)
}
```

### 13.2 Por qué PgBouncer es Crítico

```
Sin PgBouncer:
  100 pods K8s × 10 conexiones Prisma = 1000 procesos en PG
  PostgreSQL colapsa: cada proceso ocupa ~5MB RAM = 5GB solo en conexiones

Con PgBouncer (transaction mode):
  1000 conexiones lógicas → 20 conexiones PG reales
  El modo transaction libera la conexión PG inmediatamente al finalizar la transacción
  Compatible con RLS: SET LOCAL se revierte al final de cada transacción automáticamente
```

### 13.3 Estrategia de Migrations

```
Baseline (ya hecho):   00-schema.sql → prisma/migrations/0001_baseline/migration.sql
Nuevas migraciones:    prisma migrate dev --name <descripción>
Producción:            prisma migrate deploy (aplica migraciones pendientes sin interacción)
Rollback:              Crear migration inversa manualmente (Prisma no tiene rollback automático)
```

### 13.4 Triggers Automáticos del Schema (No replicar en código)

| Trigger | Tabla | Acción Automática |
|---|---|---|
| `trg_validar_cuota_plan` | `establecimientos`, `empleados`, `productos` | Bloquea INSERT si se superó la cuota del plan |
| `trg_evaluar_fidelidad_ticket` | `tickets_cola` | Al COMPLETAR: si cliente llegó a 15 cortes → genera cupón 100% |
| `trg_sincronizar_totales_orden` | `detalle_ordenes_venta` | Recalcula `subtotal`, `descuento`, `total` en `ordenes_venta` |
| `trg_descontar_inventario_venta` | `detalle_ordenes_venta` | Descuenta stock en `inventario_establecimiento` |
| `trg_incrementar_inventario_compra` | `detalle_compras_stock` | Incrementa stock al registrar compra |
| `trg_procesar_canje_cupon` | `canjes_cupon` | Aplica descuento y registra `requiere_reembolso_saas` |
| `trg_emitir_outbox_cola` | Múltiples | Escribe en `eventos_outbox` para propagación de eventos |
| `trg_auditar_cambios` | 50 tablas RLS | Registra diff JSONB en `auditoria_logs` |

> **Principio:** No duplicar lógica de triggers en TypeScript. Si el trigger lo hace, el Service simplemente ejecuta el INSERT/UPDATE y deja que PG lo complete.

---

## 14. Observabilidad

### 14.1 Logging Estructurado con Pino

```typescript
// src/main.ts
app.useLogger(app.get(Logger)); // nestjs-pino

// Cada log line es JSON:
{
  "level": "info",
  "time": "2026-11-27T14:00:00.000-04:00",
  "req": { "method": "POST", "url": "/api/v1/colas/tickets" },
  "res": { "statusCode": 201 },
  "responseTime": 42,
  "userId": "uuid...",
  "negocioId": "uuid...",
  "msg": "request completed"
}
```

### 14.2 Métricas con Prometheus

```typescript
// Métricas expuestas en GET /metrics (bloqueado en prod excepto red interna)
http_request_duration_seconds{method, route, status}  // Latencia p50/p95/p99
http_requests_total{method, route, status}             // Throughput
bullmq_jobs_total{queue, status}                       // Jobs completados/fallidos por cola
bullmq_job_duration_seconds{queue}                     // Tiempo de procesamiento de workers
active_websocket_connections{negocio_id}               // Conexiones activas por tenant
postgres_pool_connections{state}                       // Pool de conexiones PgBouncer
```

### 14.3 Alertas Recomendadas (Grafana)

| Condición | Severidad | Acción |
|---|---|---|
| `http_request_duration_seconds p99 > 2s` durante 5min | 🔴 Crítica | PagerDuty |
| `bullmq_jobs_total{status="failed"} > 50` en 10min | 🔴 Crítica | Slack + PagerDuty |
| `postgres_pool_connections{state="waiting"} > 10` | 🟡 Warning | Slack |
| `http_requests_total{status="429"} > 100` en 1min | 🟡 Warning | Slack |
| `active_websocket_connections total > 10000` | 🟡 Warning | Escalar pods |

### 14.4 Trazabilidad Distribuida (OpenTelemetry)

```typescript
// src/main.ts (antes del bootstrap NestJS)
const sdk = new NodeSDK({
  traceExporter: new OTLPTraceExporter({ url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT }),
  instrumentations: [getNodeAutoInstrumentations()], // HTTP, Prisma, Redis, BullMQ automáticos
});
sdk.start();
```

Cada request genera un `traceId` propagado como header `traceparent`. Permite ver en Grafana Tempo el span completo: HTTP → PrismaService → PostgreSQL → Redis.

---

## 15. Testing

### 15.1 Pirámide de Tests

```
        /‾‾‾‾‾‾‾‾‾‾\
       /   E2E (5%)  \     Supertest sobre NestJS app + PG real
      /‾‾‾‾‾‾‾‾‾‾‾‾‾‾\
     / Integración(25%)\   Jest + Testcontainers (PG + Redis reales)
    /‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾\
   /   Unitarios  (70%)  \  Jest + mocks — servicios aislados
  /‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾\
```

### 15.2 Casos de Test Críticos (Obligatorios)

**Auth:**
- Login correcto → retorna JWT válido
- Login 5 veces incorrectas → 429 en el 6to intento
- Usar token revocado (logout) → 401

**RLS Multi-Tenancy:**
```typescript
// test/integration/rls.integration.spec.ts
it('tenant A NO debe ver datos de tenant B', async () => {
  // Configurar RLS con userId del tenant A
  await prisma.$executeRaw`SET LOCAL app.current_user_id = '${userA_id}'`;
  const tickets = await prisma.tickets_cola.findMany();
  // TODOS los tickets deben pertenecer al negocio de A
  expect(tickets.every(t => t.negocio_id === negocioA_id)).toBe(true);
});
```

**Concurrencia de Cola:**
```typescript
// test/integration/colas.integration.spec.ts
it('NO debe crear tickets duplicados en creaciones simultáneas', async () => {
  const [r1, r2] = await Promise.allSettled([
    crearTicket({ empleado_id: empId }),
    crearTicket({ empleado_id: empId }),  // misma ventana de tiempo
  ]);
  const exitosos = [r1, r2].filter(r => r.status === 'fulfilled');
  expect(exitosos).toHaveLength(1); // solo uno debe pasar, el otro recibe 409
});
```

**Idempotencia:**
```typescript
it('segunda llamada con mismo Idempotency-Key retorna respuesta cacheada sin duplicar', async () => {
  const key = crypto.randomUUID();
  const r1 = await request(app).post('/api/v1/colas/tickets').set('Idempotency-Key', key).send(payload);
  const r2 = await request(app).post('/api/v1/colas/tickets').set('Idempotency-Key', key).send(payload);
  expect(r1.body.datos.id).toBe(r2.body.datos.id); // mismo ticket
  const count = await prisma.tickets_cola.count({ where: { ... } });
  expect(count).toBe(1); // solo 1 ticket en BD
});
```

### 15.3 Configuración de Testcontainers

```typescript
// test/setup.ts
let pgContainer: StartedPostgreSqlContainer;
let redisContainer: StartedRedisContainer;

beforeAll(async () => {
  pgContainer = await new PostgreSqlContainer('postgis/postgis:16-3.4')
    .withDatabase('peluquerias_test')
    .withUsername('postgres')
    .withPassword('test')
    .start();

  // Aplicar schema
  await execSync(`psql ${pgContainer.getConnectionUri()} -f sql/00-schema.sql`);
  await execSync(`psql ${pgContainer.getConnectionUri()} -f sql/01-seeds-referencia.sql`);

  process.env.DATABASE_URL = pgContainer.getConnectionUri();
  redisContainer = await new GenericContainer('redis:7-alpine').withExposedPorts(6379).start();
  process.env.REDIS_URL = `redis://localhost:${redisContainer.getMappedPort(6379)}`;
}, 60_000);

afterAll(async () => {
  await pgContainer.stop();
  await redisContainer.stop();
});
```

---

## 16. Dockerfile y Docker Compose

### 16.1 Dockerfile Multi-Stage

```dockerfile
# backend/Dockerfile

# ── STAGE 1: Builder ────────────────────────────────────────────
FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci --frozen-lockfile

COPY prisma ./prisma
RUN npx prisma generate

COPY . .
RUN npm run build

# Eliminar devDependencies
RUN npm ci --frozen-lockfile --only=production && npm cache clean --force

# ── STAGE 2: Runner (imagen mínima) ─────────────────────────────
FROM node:22-alpine AS runner
WORKDIR /app

# Seguridad: no ejecutar como root
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma

USER appuser

EXPOSE 3000

# Health check para Docker Compose y K8s
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3000/health/live || exit 1

CMD ["node", "dist/main"]
```

### 16.2 docker-compose.override.yml

```yaml
# Extiende el docker-compose.yml raíz añadiendo el backend y PgBouncer
version: '3.9'

services:
  pgbouncer:
    image: bitnami/pgbouncer:1.22.1
    environment:
      POSTGRESQL_HOST: peluquerias_saas_pg
      POSTGRESQL_PORT: 5432
      POSTGRESQL_DATABASE: peluquerias_saas
      POSTGRESQL_USERNAME: postgres
      POSTGRESQL_PASSWORD: postgres_dev_password
      PGBOUNCER_POOL_MODE: transaction
      PGBOUNCER_MAX_CLIENT_CONN: 1000
      PGBOUNCER_DEFAULT_POOL_SIZE: 20
      PGBOUNCER_MIN_POOL_SIZE: 5
    ports:
      - "5847:5432"
    depends_on:
      peluquerias_saas_pg:
        condition: service_healthy
    networks:
      - peluquerias_net

  api:
    build:
      context: ./backend
      dockerfile: Dockerfile
      target: runner
    container_name: peluquerias_saas_api
    restart: unless-stopped
    env_file: ./backend/.env
    environment:
      DATABASE_URL: postgresql://postgres:postgres_dev_password@pgbouncer:5432/peluquerias_saas?pgbouncer=true
      DATABASE_DIRECT_URL: postgresql://postgres:postgres_dev_password@peluquerias_saas_pg:5432/peluquerias_saas
      REDIS_URL: redis://peluquerias_saas_redis:6379
      NODE_ENV: development
    ports:
      - "3000:3000"
    depends_on:
      pgbouncer:
        condition: service_started
      peluquerias_saas_redis:
        condition: service_healthy
    networks:
      - peluquerias_net
    volumes:
      - ./backend/.env:/app/.env:ro

  worker:
    build:
      context: ./backend
      dockerfile: Dockerfile
      target: runner
    container_name: peluquerias_saas_worker
    restart: unless-stopped
    env_file: ./backend/.env
    environment:
      DATABASE_URL: postgresql://postgres:postgres_dev_password@pgbouncer:5432/peluquerias_saas?pgbouncer=true
      REDIS_URL: redis://peluquerias_saas_redis:6379
      NODE_ENV: development
      WORKER_MODE: "true"  # activa solo el WorkersModule, no el HTTP server
    depends_on:
      - api
    networks:
      - peluquerias_net

networks:
  peluquerias_net:
    external: true
    name: aaproyect-pe_peluquerias_net
```

---

## 17. CI/CD

### 17.1 Pipeline GitHub Actions

```yaml
# .github/workflows/ci.yml
name: CI Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  lint-and-typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '22', cache: 'npm' }
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck        # tsc --noEmit

  test-unit:
    runs-on: ubuntu-latest
    needs: lint-and-typecheck
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '22', cache: 'npm' }
      - run: npm ci
      - run: npm run test:unit -- --coverage
      - uses: codecov/codecov-action@v4

  test-integration:
    runs-on: ubuntu-latest
    needs: lint-and-typecheck
    services:
      # Testcontainers levanta sus propios contenedores — no es necesario aquí
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '22', cache: 'npm' }
      - run: npm ci
      - run: npm run test:integration
        env:
          SQL_DIR: ${{ github.workspace }}/sql

  build-docker:
    runs-on: ubuntu-latest
    needs: [test-unit, test-integration]
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v4
      - uses: docker/setup-buildx-action@v3
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v5
        with:
          context: ./backend
          push: true
          tags: ghcr.io/${{ github.repository }}/api:${{ github.sha }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

  deploy-staging:
    runs-on: ubuntu-latest
    needs: build-docker
    environment: staging
    steps:
      - run: |
          # Actualizar imagen en servidor staging via SSH + Docker Compose
          ssh deploy@staging.peluquerias.bo \
            "cd /app && docker compose pull api worker && docker compose up -d api worker"
```

---

## 18. Variables de Entorno

### 18.1 .env.example (Commitear este archivo)

```bash
# ════════════════════════════════════════════════
# APP
# ════════════════════════════════════════════════
NODE_ENV=development
PORT=3000
API_VERSION=v1

# ════════════════════════════════════════════════
# BASE DE DATOS
# ════════════════════════════════════════════════
# Para aplicación (via PgBouncer)
DATABASE_URL=postgresql://postgres:CAMBIAR@pgbouncer:5432/peluquerias_saas?pgbouncer=true

# Para migraciones Prisma (conexión directa, bypass PgBouncer)
DATABASE_DIRECT_URL=postgresql://postgres:CAMBIAR@localhost:5846/peluquerias_saas

DATABASE_POOL_MIN=2
DATABASE_POOL_MAX=10
DATABASE_LOG_LEVEL=warn    # error | warn | info | query

# ════════════════════════════════════════════════
# REDIS
# ════════════════════════════════════════════════
REDIS_URL=redis://localhost:6389

REDIS_TTL_SESION=604800        # 7 días en segundos
REDIS_TTL_CATALOGO=3600        # 1 hora en segundos
REDIS_TTL_PERMISOS=300         # 5 minutos en segundos
REDIS_TTL_COLA_POSICION=30     # 30 segundos

# ════════════════════════════════════════════════
# JWT — NUNCA compartir los secretos reales
# ════════════════════════════════════════════════
# Generar con: openssl genrsa -out private.pem 2048 && openssl rsa -in private.pem -pubout -out public.pem
JWT_PRIVATE_KEY_PATH=./keys/private.pem
JWT_PUBLIC_KEY_PATH=./keys/public.pem
JWT_ACCESS_TTL=900             # 15 minutos en segundos
JWT_REFRESH_TTL=604800         # 7 días en segundos

# ════════════════════════════════════════════════
# CORS
# ════════════════════════════════════════════════
ALLOWED_ORIGINS=http://localhost:3001,http://localhost:3002

# ════════════════════════════════════════════════
# TWILIO (SMS / WhatsApp)
# ════════════════════════════════════════════════
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_FROM_NUMBER=+1XXXXXXXXXX
TWILIO_WHATSAPP_NUMBER=whatsapp:+1XXXXXXXXXX

# ════════════════════════════════════════════════
# FIREBASE (Push Notifications)
# ════════════════════════════════════════════════
FIREBASE_PROJECT_ID=
FIREBASE_PRIVATE_KEY=
FIREBASE_CLIENT_EMAIL=

# ════════════════════════════════════════════════
# RESEND (Email Transaccional)
# ════════════════════════════════════════════════
RESEND_API_KEY=
RESEND_FROM_EMAIL=no-reply@peluquerias.bo

# ════════════════════════════════════════════════
# ALMACENAMIENTO DE ARCHIVOS (Videos/Fotos)
# ════════════════════════════════════════════════
STORAGE_PROVIDER=cloudflare_r2    # cloudflare_r2 | aws_s3
STORAGE_BUCKET=peluquerias-media
STORAGE_ACCOUNT_ID=               # Solo Cloudflare R2
STORAGE_ACCESS_KEY_ID=
STORAGE_SECRET_ACCESS_KEY=
STORAGE_PRESIGN_TTL=300           # 5 minutos para Presigned URLs

# ════════════════════════════════════════════════
# OBSERVABILIDAD
# ════════════════════════════════════════════════
SENTRY_DSN=
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318

# ════════════════════════════════════════════════
# TIMEZONA
# ════════════════════════════════════════════════
TZ=America/La_Paz
LOCALE=es-BO
CURRENCY=BOB

# ════════════════════════════════════════════════
# WORKER MODE (solo para contenedor worker)
# ════════════════════════════════════════════════
WORKER_MODE=false              # true = solo levanta workers, no HTTP server
```

### 18.2 Validación con Joi (falla en arranque si falta)

```typescript
// src/config/config.validation.ts
export const configValidationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'staging', 'production').required(),
  PORT: Joi.number().default(3000),
  DATABASE_URL: Joi.string().uri().required(),
  REDIS_URL: Joi.string().uri().required(),
  JWT_PRIVATE_KEY_PATH: Joi.string().required(),
  JWT_PUBLIC_KEY_PATH: Joi.string().required(),
  JWT_ACCESS_TTL: Joi.number().min(60).max(3600).default(900),
  TWILIO_ACCOUNT_SID: Joi.when('NODE_ENV', {
    is: 'production', then: Joi.string().required(), otherwise: Joi.string().optional(),
  }),
  // ... resto de variables
}).options({ allowUnknown: true });
```

---

## 19. Convenciones y Estándares de Código

### 19.1 Naming

```
Archivos:        kebab-case         → colas.service.ts, jwt-auth.guard.ts
Clases:          PascalCase         → ColasService, JwtAuthGuard
Métodos:         camelCase          → crearTicket(), obtenerPosicion()
Variables:       camelCase          → establecimientoId, fechaInicio
Constantes:      SCREAMING_SNAKE    → MAX_INTENTOS_LOGIN, TTL_SESION
DTOs:            PascalCase + Dto   → CrearTicketDto, LoginDto
Enums:           PascalCase         → EstadoTicket.EN_ATENCION
Interfaces:      Prefijo I          → IJwtPayload (opcional, equipo decide)
```

### 19.2 Reglas TypeScript Obligatorias

```json
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitReturns": true,
    "paths": {
      "@common/*": ["src/common/*"],
      "@config/*": ["src/config/*"],
      "@modules/*": ["src/modules/*"]
    }
  }
}
```

### 19.3 Formato de Respuestas HTTP

**Éxito:**
```json
{ "exito": true, "codigo": 201, "datos": { ... }, "meta": { "tiempo": "2026-11-27T14:00:00-04:00", "version": "v1" } }
```

**Error:**
```json
{ "exito": false, "codigo": 409, "error_tipo": "CONFLICTO_TICKET_DUPLICADO", "mensaje": "Ya tiene un turno activo en esta sucursal", "detalles": [] }
```

**Listado paginado (cursor-based):**
```json
{ "exito": true, "datos": [...], "paginacion": { "cursor_siguiente": "...", "hay_mas": true, "limite": 20 } }
```

### 19.4 Prohibiciones Absolutas

- ❌ `any` en tipos TypeScript — usar `unknown` y hacer type narrowing
- ❌ `console.log` — solo `this.logger.log()` (Pino estructurado)
- ❌ SQL crudo con string interpolation — siempre `prisma.$queryRaw` con template literals (protege contra inyección)
- ❌ Lógica de negocio en Controllers — solo llamadas a Services
- ❌ Acceso directo a BD desde Workers — solo via Services (reutilizan el middleware RLS)
- ❌ `try/catch` sin re-throw o log — cada excepción debe registrarse o propagarse

---

## 20. Hoja de Ruta de Implementación

```
Semana 1-2: Bootstrap + Auth
  ✦ Scaffold NestJS (nest new backend)
  ✦ prisma db pull → schema.prisma desde 00-schema.sql
  ✦ PrismaService con middleware RLS
  ✦ Módulo Auth: login, refresh, logout, ws-ticket
  ✦ Guards: JwtAuth, Roles, Permisos, Suscripcion
  ✦ Interceptors: RLS, Tenant, Transform, Logging

Semana 3: Módulos Base (Geo, Negocios, Empleados, Servicios)
  ✦ Geo: paises/departamentos/ciudades + búsqueda PostGIS
  ✦ Negocios: CRUD multi-tenant + establecimientos + fotos
  ✦ Empleados: CRUD + horarios partidos + ausencias
  ✦ Servicios: catálogo + overrides por sucursal/empleado

Semana 4-5: Core de Negocio (Colas + Citas)
  ✦ ColasService con advisory locks PG
  ✦ Todos los endpoints de ciclo de vida del ticket
  ✦ OutboxWorker básico (dispatch eventos)
  ✦ WebSocket Gateway + Socket.IO Redis Adapter
  ✦ CambioEstadoTicket → emit en tiempo real
  ✦ Motor de citas programadas + EXCLUDE USING gist

Semana 6: Ventas + Inventario + Comisiones
  ✦ POS: apertura/cierre caja + ordenes + pagos mixtos
  ✦ Inventario: compras + kárdex + ajustes manuales
  ✦ Comisiones: cálculo automático + liquidaciones

Semana 7: Notificaciones + Fidelidad + Social
  ✦ NotificacionWorker: SMS Twilio + Push FCM + Email Resend
  ✦ Fidelidad: motor cupones + 15 cortes gratis
  ✦ Social: feed TikTok + presigned URLs + reacciones

Semana 8: Reportes + SuperAdmin + Auditoría
  ✦ Reportes: ingresos, ocupación, duración servicios, comisiones
  ✦ SuperAdmin: gestión de negocios, suscripciones, reembolsos
  ✦ Auditoría: auditoria_logs con diff JSONB

Semana 9: Testing + CI/CD + Docker
  ✦ Tests de integración: RLS, concurrencia, idempotencia
  ✦ Tests E2E: flujo completo cola + venta
  ✦ Dockerfile multi-stage + docker-compose.override.yml
  ✦ GitHub Actions: lint → test → build → deploy staging

Semana 10: Hardening de Seguridad y Performance
  ✦ Rate limiting Redis por endpoint
  ✦ Circuit breakers Twilio + FCM
  ✦ Graceful shutdown + health checks K8s
  ✦ OpenTelemetry + Grafana dashboards
  ✦ Penetration testing básico: BOLA, JWT alg:none, SQL injection geo
```

---

> **Estado actual:** Base de datos al 100% (58 tablas, RLS, seeds, triggers). Backend: por iniciar.  
> **Siguiente acción:** `nest new backend --package-manager npm` → configurar `prisma db pull` → implementar `AuthModule`.
