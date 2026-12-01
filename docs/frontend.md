# Especificación de Arquitectura, Diseño Editorial y Prompt Maestro — Frontend (`frontend-web`)

> **Propósito de este documento:** Servir como especificación técnica, guía de dirección de arte (estética editorial de barbería y estética contemporánea, sin clichés genéricos de IA) y **Prompt Maestro ejecutable** para construir el proyecto `frontend-web/` conectado al backend NestJS (`/api/v1/` + Socket.IO `/ws`), documentado en [api_consulta.md](./api_consulta.md) y [Peluquerias_SaaS_API.postman_collection.json](../backend/postman/Peluquerias_SaaS_API.postman_collection.json).

---

## 1. Visión de Producto y Cobertura de Interfaces

El ecosistema atiende **5 experiencias diferenciadas** sobre una misma base arquitectónica en **Next.js (App Router + TypeScript)**:

| Experiencia / Ruta | Actor Principal | Enfoque Visual y Operativo |
|---|---|---|
| **1. Escaparate Público y Descubrimiento** (`/`, `/explorar`, `/b/[slug]`) | Cliente Global / Visitante | Estética de revista editorial de *grooming* y peluquería. Mapa geoespacial PostGIS, ficha propia por barbería (`GET /establecimientos/publico/:slug`), carta de servicios tipo sastrería, feed lookbook/reels y acceso rápido a turno o cita. |
| **2. Mi Turno y Fidelidad** (`/mi-cuenta`, `/mi-turno/[ticketId]`) | Cliente Global | Pase de turno táctil en tiempo real (WebSocket `/ws`), barra de progreso y ETA dinámico, historial de atenciones y tarjeta perforada digital de **15 cortes = 1 gratis** (`cupones`). |
| **3. Pantalla de Turnos TV (Recepción)** (`/pantalla-turnos/[establecimientoId]`) | Público en Local (TV / Kiosco) | Modo oscuro *Obsidiana & Latón* de alto contraste legible a 6 metros. Tablero en vivo sin recargas (`GET /colas/establecimiento/:id/pantalla-turnos` + Socket.IO `/ws`) con estado por sillón/barbero y aviso sonoro opcional al llamar turno. |
| **4. Consola de Barbería & POS** (`/dashboard/*`) | Dueño, Cajero, Barbero | Espacio operativo luminoso de alta legibilidad: **Estación de Sillones** (`/dashboard/colas`), **Agenda** (`/dashboard/citas`), **Caja Registradora POS** (`/dashboard/caja`), **Inventario & Kárdex** (`/dashboard/inventario`), **Equipo & Horarios**, **Servicios & Overrides**, **Comisiones**, **Reportes BI** y **RBAC**. |
| **5. Consola SaaS** (`/superadmin/*`) | SuperAdmin Global | Métricas macro SaaS, gestión y suspensión de negocios, cuotas extra, planes de suscripción, catálogos geográficos, reembolsos de fidelidad inter-negocio, visor diff de `auditoria_logs` y estado de `eventos_outbox`. |

> **Nota sobre App Móvil (Flutter):** El cliente móvil en Flutter consume exactamente los mismos contratos `/api/v1/` y `/ws`. Este documento define la arquitectura para `frontend-web/` (que incluye la experiencia pública responsive/PWA para clientes que escanean QR en el local + toda la operación B2B/POS/TV/SuperAdmin).

---

## 2. Dirección de Arte: "Atelier de Barbería & Estética" (Anti-AI Slop)

### 2.1 Qué queda ESTRICTAMENTE PROHIBIDO
Para evitar el aspecto genérico típico generado por IA:
- **NO** usar fondos negros genéricos con gradientes morados/azul neón ni *glassmorphism* con brillo cian.
- **NO** usar landing pages de SaaS clonadas (hero con mockup genérico + 3 tarjetas idénticas con íconos en círculos de colores).
- **NO** usar tipografía plana sin jerarquía editorial ni tablas crudas estilo HTML por defecto.
- **NO** saturar las tarjetas con múltiples badges de colores chillones; usar semántica sobria y materiales táctiles.

### 2.2 Lenguaje Visual Auténtico
Inspirado en **barberías contemporáneas de autor, sastrerías y casas de estética** (papel editorial, travertino, cuero espresso, latón cepillado y tableros clásicos de turnos):

#### Paleta de Color (Design Tokens CSS)
- **Modo Editorial / Backoffice (Claro cálido — defecto):**
  - `--bg-canvas`: `#F6F2EA` (Travertino / Marfil cálido)
  - `--bg-surface`: `#FFFDF9` (Papel algodón para tarjetas y tickets)
  - `--bg-subtle`: `#ECE5D8` (Lino tostado para cabeceras de tabla, hover y paneles secundarios)
  - `--border-hairline`: `#D9CFC0` (Línea fina arquitectónica)
  - `--ink-primary`: `#181411` (Espresso / Obsidiana cálida)
  - `--ink-secondary`: `#5E554B` (Tinta sepia grisácea)
  - `--accent-brass`: `#A67C46` (Latón cepillado — CTAs principales, foco, detalles premium)
  - `--accent-brass-hover`: `#8C6534`
  - `--state-open`: `#2B4C3F` (Verde eucalipto profundo — disponible / abierto / en atención)
  - `--state-called`: `#B46924` (Ámbar cálido — turno llamado / próximo)
  - `--state-danger`: `#9E3B33` (Terracota — cancelado / stock crítico / anulación)
- **Modo TV / Pantalla de Turnos (`/pantalla-turnos/[id]`):**
  - `--tv-bg`: `#12100E` (Obsidiana mate)
  - `--tv-card`: `#1C1815` (Carbón cálido)
  - `--tv-gold`: `#CFA463` (Latón luminoso para número llamado)
  - `--tv-text`: `#F5EFE6`

#### Sistema Tipográfico (`next/font/google`)
1. **Display / Marca / Títulos de Local:** `Cormorant Garamond` (pesos `500`, `600`, `700`, cursiva editorial para subtítulos y citas de estilo).
2. **Interfaz / Formularios / POS:** `Plus Jakarta Sans` (pesos `400`, `500`, `600`, `700`).
3. **Números de Ticket, Relojes, ETA, Kárdex y Precios `BOB`:** `JetBrains Mono` con `tabular-nums` obligatorio para evitar saltos visuales en tiempo real.

#### Piezas UI Distintivas e Innovadoras
1. **Carta de Servicios tipo Menú de Sastrería (`ServiceLedger`):** Lista con líneas punteadas elegantes entre el nombre del servicio, duración estimada (`30 min`) y precio (`Bs 45.00`), con indicador de override por sucursal o barbero.
2. **Pase de Turno Físico (`BarberTicketPass`):** Tarjeta con muescas laterales tipo boleto clásico de barbería, tipografía monoespaciada grande para el `numero_ticket` (ej. `Q19-2`), cronómetro/ETA dinámico y animación discreta cuando pasa a `LLAMADO`.
3. **Tablero de Sillones en Tiempo Real (`ChairBoard`):** Cada barbero se presenta como una **Estación / Sillón** física con su estado (`Disponible`, `En Atención`, `Pausa`, `Ausente`), el cliente actual en silla con temporizador en vivo, y la fila vertical debajo con botones de acción rápida (`Llamar`, `Iniciar`, `Pausar`, `+ Servicio en sillón`, `Completar`, `Transferir`).
4. **Registradora POS Split (`PosRegister`):** Izquierda: pestañas rápidas *Servicios / Productos / Tickets listos para cobrar*; Derecha: recibo en papel continuo con selector de cliente, aplicación de cupón de fidelidad y **pagos divididos** (`EFECTIVO`, `QR_SIMPLE`, `TIGO_MONEY`, `TARJETA_DEBITO`, `TARJETA_CREDITO`, `TRANSFERENCIA_BANCARIA`).
5. **Tarjeta de Fidelidad Perforada (`LoyaltyPunchCard`):** Representación visual de 15 sellos de barbero que muestran el progreso real del cliente hacia su corte gratis.

---

## 3. Stack Tecnológico Obligatorio (`frontend-web`)

| Capa | Herramienta | Justificación |
|---|---|---|
| **Framework** | **Next.js 15 (App Router) + TypeScript (`strict: true`)** | SSR/SEO para escaparates `/b/[slug]`, rutas aisladas por layout para POS, TV y SuperAdmin. |
| **Estilos y Primitivas** | **Tailwind CSS v4 + Radix UI (`shadcn/ui` customizado con tokens del Atelier)** | Accesibilidad total en modales/drawers/menus sin heredar la estética por defecto de Tailwind. |
| **Estado Servidor** | **TanStack Query v5** | Paginación por cursor (`cursor_siguiente`), invalidación optimista y caché segmentada por `negocioId`. |
| **Estado UI Local** | **Zustand** | Solo para estado efímero de sesión activa (`negocioId` seleccionado, `establecimientoId` activo, carrito POS, preferencias de sonido en TV). |
| **HTTP Client** | **Axios** | Interceptores limpios para `Bearer JWT`, `X-Business-Id`, `Idempotency-Key` y cola única de refresh token. |
| **Validación y Forms** | **React Hook Form + Zod** | Validación sincronizada con DTOs de NestJS y mensajes localizados (`es-BO`). |
| **Tiempo Real** | **Socket.IO Client (`socket.io-client`)** | Conexión nativa al gateway `@WebSocketGateway({ namespace: '/ws' })` de NestJS. |
| **Mapas (Costo \$0)** | **MapLibre GL JS (`react-map-gl/maplibre`) o Leaflet** con tiles OpenStreetMap/Carto Positron | Búsqueda geoespacial PostGIS sin costos de Google Maps API. |
| **Tablas y BI** | **TanStack Table v8 + Recharts** | Kárdex, logs de auditoría con visor JSON diff, horas pico y rentabilidad. |
| **Testing** | **Vitest + Testing Library + Playwright** | Pruebas unitarias de dominio (`core/domain`), adaptadores HTTP y flujos críticos E2E (login → cola → POS). |

---

## 4. Arquitectura Limpia del Frontend (`Clean Architecture + Feature-Sliced`)

El código **NO** debe mezclar llamadas `fetch`/`axios` dentro de componentes React ni lógica de negocio dentro de páginas de Next.js. Estructura obligatoria dentro de `frontend-web/src/`:

```text
frontend-web/src/
├── app/                                 # Capa 4: Routing Next.js App Router (solo composición)
│   ├── layout.tsx                       # Fuentes (Cormorant, Plus Jakarta, JetBrains Mono) + Providers
│   ├── (public)/                        # Escaparate editorial público
│   │   ├── page.tsx                     # Home editorial + buscador PostGIS cercano
│   │   ├── explorar/page.tsx            # Mapa interactivo + filtros por ciudad/servicio
│   │   └── b/[slug]/page.tsx            # Micro-sitio público de barbería (SSR + SEO)
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   ├── registro/page.tsx
│   │   └── recuperar-clave/page.tsx
│   ├── pantalla-turnos/
│   │   └── [establecimientoId]/page.tsx # Modo TV Obsidiana/Latón full-screen + WS
│   ├── (cliente)/
│   │   ├── mi-cuenta/page.tsx           # Perfil, favoritos, historial, cupones fidelidad
│   │   └── mi-turno/[ticketId]/page.tsx # Pase de turno vivo + ETA
│   ├── (dashboard)/                     # Panel B2B (requiere JWT + X-Business-Id)
│   │   ├── layout.tsx                   # Shell: selector de negocio/sucursal + sidebar por permisos RBAC
│   │   ├── page.tsx                     # Resumen operativo del día (/reportes/dashboard)
│   │   ├── colas/page.tsx               # Estación de Sillones en tiempo real
│   │   ├── citas/page.tsx               # Agenda + disponibilidad + check-in a cola
│   │   ├── caja/page.tsx                # Apertura/cierre turno + POS + gastos
│   │   ├── inventario/page.tsx          # Productos, categorías, proveedores, compras y kárdex
│   │   ├── servicios/page.tsx           # Catálogo + overrides por sucursal/empleado
│   │   ├── empleados/page.tsx           # Barberos, sucursales, horarios partidos y ausencias
│   │   ├── comisiones/page.tsx          # Reglas y liquidaciones
│   │   ├── reportes/page.tsx            # BI: ingresos, ocupación, horas pico, rentabilidad
│   │   ├── social/page.tsx              # Publicación de reels/fotos (Presigned URL) y reseñas
│   │   └── configuracion/page.tsx       # Negocio, sucursales, feriados, RBAC y suscripción SaaS
│   └── (superadmin)/                    # Consola Global (requiere es_admin_global = true)
│       ├── layout.tsx
│       ├── page.tsx                     # Métricas globales SaaS (/superadmin/metricas)
│       ├── negocios/page.tsx            # Activación/suspensión y extra-cuotas
│       ├── planes/page.tsx              # CRUD planes SaaS y reglas globales de fidelidad
│       ├── geo/page.tsx                 # Países, departamentos, ciudades
│       ├── auditoria/page.tsx           # Logs JSONB diff + eventos outbox pendientes
│       └── reembolsos/page.tsx          # Reembolsos de cupones inter-negocio
│
├── core/                                # Núcleo independiente de UI y frameworks
│   ├── domain/                          # Capa 1: Entidades, tipos, Value Objects y reglas puras
│   │   ├── auth.types.ts                # TokenPair, AuthUser, RolCodigo
│   │   ├── money.ts                     # Formateo BOB ("Bs 45.00"), cálculo de cambio y totales
│   │   ├── queue.ts                     # Máquina de estados ticket, cálculo ETA local
│   │   └── permissions.ts               # Helpers de evaluación RBAC (hasPermiso)
│   ├── ports/                           # Capa 2: Contratos (interfaces) de infraestructura
│   │   ├── http-client.port.ts
│   │   └── storage.port.ts
│   └── infrastructure/                  # Capa 3: Implementaciones concretas
│       ├── http/
│       │   ├── axios-client.ts          # Interceptores JWT, X-Business-Id, Idempotency-Key, Refresh queue
│       │   ├── api-envelope.ts          # Unwrap { exito, codigo, datos, meta } y ApiError tipado
│       │   └── endpoints.ts             # Mapa tipado centralizado de rutas /api/v1/*
│       ├── ws/
│       │   └── socket-client.ts         # Singleton Socket.IO (/ws), rooms est:<id>, bridge a QueryClient
│       └── storage/
│           └── presigned-upload.ts      # POST /social/publicaciones/subir-url -> PUT directo a MinIO/R2
│
├── features/                            # Módulos de negocio verticales (cada uno autónomo)
│   ├── auth/                            # api/, hooks/, schemas/, components/
│   ├── geo/                             # Búsqueda PostGIS, mapa, slug público
│   ├── colas/                           # ChairBoard, TicketPass, Pantalla TV, acciones de turno
│   ├── citas/                           # Calendario, slots disponibles, check-in
│   ├── ventas-caja/                     # Turno caja, PosRegister, pagos mixtos, gastos
│   ├── inventario/                      # Productos, compras ENTRADA, ajustes, kárdex
│   ├── empleados/                       # Staff, horarios partidos, ausencias
│   ├── servicios/                       # Catálogo + overrides por sucursal/barbero
│   ├── comisiones/                      # Reglas y liquidaciones
│   ├── fidelidad/                       # Reglas, tarjeta 15 cortes, validación cupón
│   ├── social/                          # Feed vertical, likes, comentarios, reseñas, upload S3
│   ├── reportes/                        # Gráficas BI y métricas
│   ├── rbac-negocio/                    # Roles, permisos, miembros, sucursales, feriados
│   └── superadmin/                      # Negocios, planes, geo admin, auditoría, outbox
│
└── shared/                              # UI kit del Atelier (cero lógica de negocio)
    ├── ui/                              # Button, Card, TicketCard, Dialog, DataTable, Badge, Drawer
    ├── layouts/                         # AtelierNavbar, DashboardShell, TvShell
    └── hooks/                           # useDebounce, useMediaQuery, useSoundAlert
```

---

## 5. Contratos Técnicos Críticos que el Frontend DEBE Respetar

Estos contratos fueron verificados directamente sobre el código fuente de `backend/src/` y la colección Postman:

### 5.1 Envelope HTTP Estándar (`TransformInterceptor`)
Todas las respuestas exitosas del backend llegan envueltas así:
```json
{
  "exito": true,
  "codigo": 200,
  "datos": { "...": "..." },
  "meta": {
    "servidor_tiempo": "2026-11-30T23:00:00.000Z",
    "version_api": "v1"
  }
}
```
El interceptor de `axios-client.ts` debe desenvolver `response.data.datos` automáticamente y exponer un `ApiError` tipado cuando `exito === false` (`codigo`, `error_tipo`, `mensaje`, `detalles`).

### 5.2 Autenticación JWT y Refresh Token sin Race Conditions
- `POST /api/v1/auth/login` (y `POST /api/v1/auth/login-social`) retornan:
  `{ token_acceso: string, token_refresco: string, expira_en: number }`.
- Perfil del usuario autenticado: `GET /api/v1/usuarios/perfil`.
- Refresh token: `POST /api/v1/auth/refrescar-token` enviando `{ token_refresco }`.
  - Si múltiples requests paralelas reciben `401`, **solo una** debe ejecutar `/auth/refrescar-token` mientras las demás esperan en cola y luego se reintentan con el nuevo `token_acceso`.
- Logout: `POST /api/v1/auth/logout` (HTTP `204`).

### 5.3 Multi-Tenancy (`X-Business-Id`)
- Toda operación B2B/Staff requiere la cabecera **`X-Business-Id: <UUID>`**.
- El frontend debe mantener el `negocioId` activo en estado + persistencia de sesión y adjuntarlo en el interceptor HTTP **únicamente** en rutas de tenant (nunca en rutas públicas globales `/geo/*`, `/establecimientos/buscar`, `/establecimientos/cercanos`, `/establecimientos/publico/:slug`, `/social/feed` o `/superadmin/*` salvo que el endpoint lo requiera).
- Si cambia el negocio activo, se debe ejecutar `queryClient.clear()` para evitar contaminación visual entre tenants.

### 5.4 Idempotencia Obligatoria (`Idempotency-Key`)
Para prevenir tickets duplicados o cobros dobles por doble clic o reconexión de red, el cliente HTTP debe generar e inyectar `Idempotency-Key: <UUID v4>` (generado por intento de acción en el formulario/botón y reutilizado en reintentos de red de la misma acción) en:
- `POST /api/v1/colas/tickets`
- `POST /api/v1/caja/apertura`
- `POST /api/v1/ventas/ordenes`
- `POST /api/v1/ventas/ordenes/:id/pagos`
- `POST /api/v1/citas`

### 5.5 Tiempo Real con Socket.IO (`/ws`)
Basado en [notificaciones.gateway.ts](../backend/src/notificaciones/notificaciones.gateway.ts):
- Conectar a `${NEXT_PUBLIC_WS_URL}/ws` (ej. `http://localhost:3000/ws`).
- Enviar autenticación en handshake:
  ```ts
  io(`${wsUrl}/ws`, {
    auth: { token: tokenAcceso },
    query: { establecimiento_id: establecimientoId },
    transports: ['websocket'],
  });
  ```
- Para sesiones que requieran ticket efímero: `GET /api/v1/auth/ws-ticket`.
- El servidor emite eventos en el canal **`'evento'`** con payload `{ canal, ...datos }` para rooms `est:<establecimiento_id>` y `usr:<usuario_id>`. Al recibir `'evento'`, invalidar las queries correspondientes (`['colas', establecimientoId]`, `['pantalla-turnos', establecimientoId]`, `['citas', establecimientoId]`, `['notificaciones']`).

### 5.6 Subida Segura de Media (MinIO / S3 Presigned URLs)
1. Solicitar firma al backend: `POST /api/v1/social/publicaciones/subir-url`.
2. Subir el archivo binario directamente al Object Storage (`PUT <presigned_url>` con el `Content-Type` exacto, **sin** `Authorization` de NestJS).
3. Confirmar creación de publicación: `POST /api/v1/social/publicaciones` con la URL resultante.

---

## 6. Prompt Maestro (Copiar y Pegar para Crear el Proyecto)

Usa el siguiente prompt íntegro cuando quieras que un agente cree el proyecto `frontend-web/`:

```text
Actúa como Principal Frontend Architect, Staff Engineer en Next.js/TypeScript y Lead Product Designer especializado en interfaces editoriales de lujo y sistemas POS/tiempo real.

Tu misión es diseñar, estructurar y construir desde cero el proyecto `frontend-web/` en la raíz de este repositorio, siguiendo estrictamente la arquitectura, dirección de arte y contratos reales del backend existente.

### 1. LECTURA OBLIGATORIA PREVIA (NO INVENTES CONTRATOS)
Antes de escribir código, inspecciona directamente estos archivos del repositorio para obtener las rutas exactas, DTOs, payloads, variables y respuestas reales:
1. `docs/frontend.md` (este documento — arquitectura, paleta editorial y reglas obligatorias)
2. `docs/api_consulta.md` (catálogo de endpoints, cabeceras, errores y paginación)
3. `backend/postman/Peluquerias_SaaS_API.postman_collection.json` (fuente de verdad de requests, bodies y variables de prueba)
4. `backend/src/auth/auth.controller.ts` y `backend/src/auth/auth.service.ts` (rutas reales de auth y estructura `TokenPair`)
5. `backend/src/common/interceptors/transform.interceptor.ts` (envelope `{ exito, codigo, datos, meta }`)
6. `backend/src/notificaciones/notificaciones.gateway.ts` (Socket.IO `namespace: '/ws'`, `auth.token`, `query.establecimiento_id`, evento `'evento'`)
7. `backend/src/geo/establecimientos-busqueda.controller.ts` y `backend/src/colas/colas.controller.ts`
8. `backend/.env` (revisar `PORT=3000`, `API_VERSION=v1` y `ALLOWED_ORIGINS=http://localhost:3001,http://localhost:3002`)

### 2. DIRECCIÓN DE ARTE ESTRICTA (PROHIBIDO ESTÉTICA GENÉRICA DE IA)
- El sistema debe lucir como una auténtica **Casa de Barbería & Estudio de Estética Contemporánea ("Atelier")**, NO como un dashboard SaaS genérico de IA.
- PROHIBIDO: fondos oscuros con gradientes morado/azul neón, tarjetas SaaS genéricas con íconos en círculos de colores, exceso de badges chillones o tablas sin diseño.
- PALETA OBLIGATORIA:
  - Claro Editorial / Backoffice: Canvas `#F6F2EA` (travertino cálido), superficies `#FFFDF9`, paneles secundarios `#ECE5D8`, bordes `#D9CFC0`, tinta `#181411`, acento latón `#A67C46`, verde eucalipto `#2B4C3F` (disponible/activo), ámbar `#B46924` (llamado), terracota `#9E3B33` (alerta/cancelado).
  - Modo TV (`/pantalla-turnos/[establecimientoId]`): Fondo `#12100E`, tarjetas `#1C1815`, acento `#CFA463`, texto `#F5EFE6`, legible a 6 metros.
- TIPOGRAFÍA (`next/font/google`):
  - Títulos editoriales: `Cormorant Garamond`
  - UI y formularios: `Plus Jakarta Sans`
  - Tickets, relojes, ETA, Kárdex y moneda `BOB` (`Bs`): `JetBrains Mono` (`tabular-nums`).

### 3. ARQUITECTURA LIMPIA OBLIGATORIA (`frontend-web/src/`)
Implementa estrictamente 4 capas desacopladas (ningún componente React debe llamar `fetch`/`axios` directo ni contener reglas de negocio complejas):
1. `src/core/domain/`: Entidades TypeScript puras, enums de estado de ticket/cita/pago, formateo `BOB`, validación de permisos RBAC.
2. `src/core/ports/` y `src/core/infrastructure/`:
   - `axios-client.ts`: Desenvuelve `{ exito, datos }`, inyecta `Authorization: Bearer`, `X-Business-Id` (cuando aplique), `Idempotency-Key` (UUID en `POST` críticos), maneja cola única de refresh en `/api/v1/auth/refrescar-token` ante `401`, y normaliza errores `{ error_tipo, mensaje, detalles }`.
   - `socket-client.ts`: Singleton Socket.IO en `/ws` que escucha `'evento'` e invalida las queries de TanStack Query por `establecimiento_id`.
   - `presigned-upload.ts`: Flujo directo a MinIO/S3 (`POST /social/publicaciones/subir-url` -> `PUT` binario directo).
3. `src/features/*`: Módulos verticales autónomos (`api/`, `hooks/`, `schemas/` con Zod, `components/`).
4. `src/app/*`: Next.js App Router limpio con grupos `(public)`, `(auth)`, `(cliente)`, `(dashboard)`, `(superadmin)` y `pantalla-turnos/[establecimientoId]`.

### 4. PLAN DE CONSTRUCCIÓN INCREMENTAL (EJECUTA EN ORDEN Y VERIFICA CADA FASE)
- **Fase 1 — Fundación & Design System:** Inicializa `frontend-web/` (Next.js App Router, TypeScript strict, Tailwind, Radix/shadcn customizado, TanStack Query, Zustand, Socket.IO, Zod). Configura el puerto local `3001` en `package.json` (`next dev -p 3001`) para coincidir con `ALLOWED_ORIGINS` del backend, crea `.env.local` (`NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1`, `NEXT_PUBLIC_WS_URL=http://localhost:3000`) y construye los componentes base del Atelier (`TicketPass`, `ServiceLedger`, `AtelierShell`).
- **Fase 2 — Auth, Tenant Context y Escaparate Público:** Implementa `/login`, `/registro`, `/recuperar-clave`, selector de negocio/establecimiento en el shell, mapa geoespacial cercano (`/`, `/explorar` con `GET /establecimientos/cercanos` y `buscar`) y micro-sitio editorial de barbería (`/b/[slug]` con `GET /establecimientos/publico/:slug`).
- **Fase 3 — Motor de Colas en Tiempo Real + Pantalla TV + Citas:** Implementa `/dashboard/colas` (tablero por barbero/sillón con `llamar`, `iniciar`, `pausar`, `reanudar`, `completar`, `no-asistio`, `cancelar`, `transferir` y `+ servicio en sillón`), `/mi-turno/[ticketId]`, `/pantalla-turnos/[establecimientoId]` en modo Obsidiana/Latón con Socket.IO `/ws`, y `/dashboard/citas` (disponibilidad, programación y `checkin` a cola).
- **Fase 4 — POS, Caja e Inventario:** Implementa `/dashboard/caja` (apertura/cierre de turno, POS split con orden de venta + pagos múltiples + anulación y gastos) y `/dashboard/inventario` (productos, categorías, proveedores, compras ENTRADA, ajustes y Kárdex paginado por cursor).
- **Fase 5 — Operación Completa, Social y Reportes BI:** Implementa gestión de servicios y overrides (`/dashboard/servicios`), empleados/horarios partidos/ausencias (`/dashboard/empleados`), comisiones y liquidaciones, fidelidad (`cupones`), feed social + subida a MinIO (`/dashboard/social`), RBAC (`/dashboard/configuracion`) y reportes BI (`/dashboard/reportes`).
- **Fase 6 — Consola SuperAdmin:** Implementa `/superadmin/*` (métricas SaaS, negocios/estados/extra-cuotas, planes, geo, reembolsos de fidelidad, visor diff JSONB de auditoría y eventos outbox).

### 5. CRITERIOS DE VERIFICACIÓN OBLIGATORIOS
- Ejecuta `npm run typecheck`, `npm run lint` y `npm run build` sin errores TypeScript ni warnings críticos.
- Verifica conectividad real contra el backend local (`http://localhost:3000/api/v1`) usando los usuarios seed reales:
  - Dueño: `dueno1@negocio.pe` / `Dueno2024!` (Negocio: `a0000000-0000-0000-0000-000000000001`)
  - Cajero: `cajero1@negocio.pe` / `Dueno2024!`
  - Barbero: `barbero1@negocio.pe` / `Dueno2024!`
  - Cliente: `cliente1@correo.pe` / `Cliente2024!`
  - SuperAdmin: `superadmin@peluquerias.bo` / `SuperAdmin2024!`
- Crea pruebas unitarias en `core/domain` y pruebas E2E básicas verificando renderizado limpio, ausencia de errores de consola/CORS y flujo de cola en tiempo real.
```

---

## 7. Checklist Rápido Antes de Empezar a Generar `frontend-web/`

1. Infraestructura Docker levantada (`postgres` `:5846`, `redis` `:6389`, `minio` `:9090/:9091`) y seeds cargados.
2. Backend NestJS corriendo en `http://localhost:3000` (`backend/.env` ya permite `http://localhost:3001` y `http://localhost:3002` en `ALLOWED_ORIGINS`).
3. Ejecutar `frontend-web` en el puerto `3001` (`next dev -p 3001`) para evitar bloqueos CORS tanto en REST como en WebSockets `/ws`.
