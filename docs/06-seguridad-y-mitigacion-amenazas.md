# Arquitectura de Ciberseguridad, Vectores de Ataque y Hardening
## Plataforma SaaS Multi-Tenant Nacional para Peluquerías, Barberías y Salones de Belleza

---

## 1. Vectores de Ataque Críticos y Estrategias de Mitigación (OWASP Top 10 API)

Un atacante o auditor de seguridad ofensiva (Penetration Tester) intentará vulnerar la plataforma explotando puntos ciegos en la autenticación, la concurrencia, el aislamiento de datos (Multi-Tenancy) o la infraestructura en tiempo real. 

A continuación se detallan las vulnerabilidades reales, cómo intentaría explotarlas un hacker y la defensa técnica exacta implementada en código, base de datos e infraestructura:

---

### 1.1 Falsificación y Secuestro de Tenant (BOLA / IDOR en Multi-Tenancy)
- **El Ataque:** El hacker se registra como cliente o dueño de la Barbería A (`tenant_id = A`). Luego, intercepta con *Burp Suite* la petición `GET /api/v1/ventas/ordenes` o `GET /api/v1/clientes` y altera la cabecera HTTP:
  ```http
  X-Business-Id: <UUID_DE_BARBERIA_B_COMPETIDORA>
  ```
  Si el backend lee ciegamente `X-Business-Id` sin contrastar la membresía del usuario, el atacante descarga la base de datos de clientes, facturación y fórmulas de la competencia.
- **La Mitigación Técnica (Backend + PostgreSQL):**
  1. **Validación Criptográfica en Middleware/Guard (NestJS/Laravel):**
     El backend extrae el `usuario_id` del JWT firmado. Antes de ejecutar cualquier consulta, consulta la relación en memoria Redis (`SET` de negocios del usuario) o tabla `miembros_negocio`:
     ```sql
     SELECT 1 FROM miembros_negocio 
     WHERE usuario_id = :jwt_usuario_id 
       AND negocio_id = :header_business_id 
       AND esta_activo = true;
     ```
     Si la relación no existe, se aborta inmediatamente con `403 Forbidden` (`FORBIDDEN_TENANT_ACCESS`).
  2. **Row Level Security (RLS) Mandatorio en Base de Datos:**
     Incluso si un desarrollador olvida poner `WHERE negocio_id = ...` en el backend, PostgreSQL bloquea el acceso en el motor físico:
     ```sql
     SET LOCAL app.negocio_actual_id = :header_business_id_validado;
     -- RLS actúa a nivel de tupla física con FORCE ROW LEVEL SECURITY
     ```

---

### 1.2 Vulnerabilidades en JWT (JSON Web Tokens)
- **Vectores de Ataque Típicos:**
  1. *Ataque `alg: none`:* El hacker altera el header del token enviando `"alg": "none"` sin firma.
  2. *Replay Attack / Token Robado:* Si un hacker intercepta un JWT en una red WiFi pública, puede usarlo indefinidamente si no expira o no puede revocarse.
  3. *Confusión de Firma (HMAC vs RSA):* Enviar una clave pública RSA para ser validada con el algoritmo HMAC.
- **La Mitigación Técnica:**
  - **Tokens Duales Asimétricos (RS256):**
    - `Access Token`: Vida ultracorta (**15 minutos máx**). Contiene sólo claims necesarios (`sub`, `rol_global`, `tipo_usuario`). Firmado con clave privada del servidor; los microservicios sólo tienen la clave pública para verificar.
    - `Refresh Token`: Vida de 7 a 30 días, guardado en cookie segura `HttpOnly`, `SameSite=Strict`, `Secure`.
  - **Lista Negra / Revocación Instantánea en Redis:**
    Al hacer logout o cambiar clave, el `jti` (JWT ID único) o el `usuario_id` se ingresa a Redis con un TTL igual al tiempo remanente del token:
    ```
    SET blacklist:jwt:<jti> "revoked" EX 900
    ```
    El middleware de autenticación valida: si existe `blacklist:jwt:<jti>` en Redis, retorna `401 Unauthorized` de inmediato.
  - **Rechazo de Algoritmos Inseguros:** La librería de JWT rechaza explícitamente cualquier algoritmo que no sea `RS256` o `EdDSA`.

---

### 1.3 Rate Limiting, Brute Force y Denegación de Servicio (DoS / DDoS)
- **El Ataque:**
  1. *Fuerza bruta de claves:* Intentar millones de contraseñas en `POST /api/v1/auth/login`.
  2. *Agotamiento de SMS/Push:* Bombardear `POST /api/v1/auth/olvide-clave` o difusión masiva para generar costos en Firebase/Twilio.
  3. *DoS de Locks en Colas:* Mandar 5,000 peticiones concurrentes para saturar los advisory locks de PostgreSQL.
- **La Mitigación Técnica con Algoritmo Token Bucket en Redis:**
  Implementar **Rate Limiting por Nivel** mediante Nginx / Cloudflare y Middleware Redis (`redis-cell` o scripts Lua atómicos):

| Endpoint / Módulo              | Límite Máximo  | Ventana  | Identificador de Bloqueo          | Acción ante Infracción                                                          |
| ------------------------------ | :------------: | :------: | --------------------------------- | ------------------------------------------------------------------------------- |
| `POST /auth/login`             |   5 intentos   | 1 minuto | IP + Correo                       | Bloqueo temporal por 15 min (`429 Too Many Requests`) + Notificación de alerta. |
| `POST /auth/olvide-clave`      |   3 intentos   |  1 hora  | IP + Correo                       | `429 Too Many Requests`.                                                        |
| `POST /colas/tickets`          |   10 turnos    |  1 hora  | `usuario_id` + Device Fingerprint | Previene acaparamiento ficticio de turnos.                                      |
| Endpoints Públicos de Búsqueda | 60 peticiones  | 1 minuto | IP                                | `429 Too Many Requests`.                                                        |
| API General Autenticada        | 300 peticiones | 1 minuto | `usuario_id`                      | Control de cuota por token.                                                     |

---

### 1.4 Inyección SQL Espacial y Ataques DoS a PostGIS
- **El Ataque:**
  1. *Inyección SQL en funciones espaciales:* Concatenar strings en `ST_MakePoint(:lng, :lat)`.
  2. *DoS por Polígonos y Radios Masivos:* El atacante llama `GET /establecimientos/cercanos?radio_metros=50000000` (todo el planeta) o envía geometrías con millones de vértices para que PostgreSQL agote la CPU calculando intersecciones espaciales complejas.
- **La Mitigación Técnica:**
  - **Parámetros Tipados y Sanitizados:** Uso estricto de Prepared Statements tipados como `DOUBLE PRECISION` y `INTEGER`. Jamás concatenación de SQL (`$1, $2`).
  - **Límites Físicos Estrictos en Funciones de Base de Datos:**
    ```sql
    -- En la función buscar_establecimientos_cercanos():
    v_radio_metros := LEAST(COALESCE(p_radio_metros, 5000), 50000); -- Máximo 50 km (no permite buscar en todo el continente)
    v_limite := LEAST(COALESCE(p_limite, 20), 100); -- Máximo 100 resultados
    ```
  - **Índice Espacial GiST Indexado:**
    Las búsquedas usan el operador espacial `ST_DWithin` que aprovecha el índice GiST (`idx_establecimientos_ubicacion_gist`), evitando Table Scans secuenciales.

---

### 1.5 Secuestro y Desbordamiento en WebSockets / Real-Time
- **El Ataque:**
  1. *Conexión WebSocket Anónima:* Conectarse sin autenticar y espiar turnos ajenos.
  2. *Suscripción a Canales Cruzados:* Un usuario intenta suscribirse a `cola:<barberia_ajena_id>` para escuchar en tiempo real quién se atiende y cuánto dinero ingresa.
  3. *DoS por Socket Flooding:* Abrir 20,000 conexiones WebSocket simultáneas hasta consumir los file descriptors del servidor (C10K problem).
- **La Mitigación Técnica:**
  - **Handshake Autenticado (Ticket Temporal):** Al iniciar la conexión WS (`wss://`), el cliente debe enviar un ticket de un solo uso generado previamente vía HTTPS (`GET /api/v1/auth/ws-ticket` con TTL de 30 segundos) o cabecera `Authorization: Bearer <JWT>`. Si no es válido, el handshake HTTP 101 se rechaza.
  - **Canal con RBAC Granular:**
    Al recibir `subscribir:cola`, el WebSocket Gateway valida si el usuario tiene permiso sobre esa sucursal o si es un cliente que sólo puede escuchar su propio `ticket_id`.
  - **Heartbeats & Ping/Pong de Detección de Caídos:**
    Heartbeat cada 25 segundos. Conexiones zombi se terminan automáticamente liberando memoria en Redis Adapter.

---

### 1.6 Race Conditions en Dinero, Stock y Turnos (Advisory Locks & Idempotencia)
- **El Ataque:**
  Un usuario presiona "Sacar Turno" o "Cobrar Venta" 10 veces en un segundo con herramientas de testing multihilo (JMeter). Si el backend lee primero y luego actualiza sin bloqueos atómicos, se pueden generar turnos duplicados con la misma posición física o ventas con stock negativo.
- **La Mitigación Técnica:**
  - **Cabecera `Idempotency-Key`:**
    El backend utiliza una tabla de control de idempotencia (`claves_idempotencia`) y cache Redis:
    Si la clave UUID ya fue vista en los últimos 120 segundos, no ejecuta la lógica nuevamente y devuelve el payload ya procesado.
  - **PostgreSQL Advisory Locks por Barbero:**
    ```sql
    PERFORM pg_advisory_xact_lock(hashtext('cola:' || p_establecimiento_id || ':' || p_empleado_id));
    ```
    Garantiza que sólo una transacción a la vez calcule posiciones y duraciones para ese barbero específico, sin bloquear a los demás barberos de la sucursal ni del país.
  - **Constraint de Base de Datos `uq_posicion_cola_activa`:**
    Garantiza físicamente que nunca existan dos turnos con la misma posición activa simultáneamente para un mismo barbero.

---

### 1.7 Secuestro de Archivos y Subida de Malware (Videos y Fotos)
- **El Ataque:**
  Un usuario sube un archivo `.php`, `.sh` o un archivo binario malicioso simulando ser un video de corte de cabello para que el servidor lo ejecute.
- **La Mitigación Técnica (Zero-Upload Backend):**
  - El servidor backend **jamás recibe binarios de archivos**.
  - **Presigned URLs con Tipado Estricto:**
    El endpoint `POST /api/v1/social/publicaciones/subir-url` genera un enlace firmado temporal directo a Cloudflare R2 / AWS S3 con:
    1. Restricción estricta de Content-Type (`video/mp4`, `video/webm`, `image/jpeg`).
    2. Restricción estricta de tamaño máximo (`Content-Length-Range`: máx 50MB para reels, 5MB para fotos).
    3. Expiración de la URL en 5 minutos.
  - El bucket de S3/R2 tiene la ejecución de scripts completamente deshabilitada (`Content-Disposition: attachment` o servido a través de CDN que sólo renderiza streams de video HLS).

---

## 2. Topología de Red y Arquitectura de Infraestructura Blindada

```
                                [ CLIENTE MÓVIL / WEB ]
                                           │
                                           ▼ (HTTPS / TLS 1.3 - WAF Cloudflare)
                              ┌─────────────────────────┐
                              │  Cloudflare Edge / WAF  │  <-- Anti-DDoS, Geo-Bloqueo,
                              └────────────┬────────────┘      SSL Offloading, Bot Filter
                                           │
                                           ▼
                              ┌─────────────────────────┐
                              │   API Gateway / Nginx   │  <-- Rate Limiting por IP,
                              └────────────┬────────────┘      CORS estricto, Security Headers
                                           │
                     ┌─────────────────────┴─────────────────────┐
                     ▼                                           ▼
        ┌─────────────────────────┐                 ┌─────────────────────────┐
        │   NestJS REST API (v1)  │                 │  WebSocket Gateway / WS │
        └────────────┬────────────┘                 └────────────┬────────────┘
                     │                                           │
                     ├─────────────────────┬─────────────────────┤
                     ▼                     ▼                     ▼
        ┌────────────────────────┐  ┌─────────────┐  ┌────────────────────────┐
        │  PostgreSQL 16 + GIS   │  │   Redis 7   │  │ Cloudflare R2 / AWS S3 │
        │  (RLS + Advisory Locks)│  │ (PubSub/TTL)│  │ (Videos Reels / Fotos) │
        └────────────────────────┘  └─────────────┘  └────────────────────────┘
```

---

## 3. Cabeceras de Seguridad Obligatorias del API Gateway

Todas las respuestas emitidas por el backend deben incorporar las siguientes cabeceras HTTP de protección:

```http
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Content-Security-Policy: default-src 'none'; frame-ancestors 'none';
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: geolocation=(), camera=(), microphone=()
```

---

## 4. Checklist de Seguridad para Despliegue en Producción

- [x] **PostgreSQL:** Parámetro `ssl = on` obligatorio para conexiones remotas.
- [x] **PostgreSQL:** Rol de aplicación sin privilegios de `SUPERUSER` ni `BYPASSRLS`.
- [x] **PostgreSQL:** RLS forzado (`FORCE ROW LEVEL SECURITY`) en todas las tablas transaccionales.
- [x] **Redis:** Clave de autenticación robusta configurada (`requirepass`) y comando `FLUSHALL` / `CONFIG` renombrado o deshabilitado.
- [x] **JWT:** Clave asimétrica RS256 con rotación periódica y expiración de 15 minutos en Access Tokens.
- [x] **CORS:** Restringido a los dominios autorizados de la empresa (sin comodín `*` en producción).
- [x] **Idempotencia:** Cabecera `Idempotency-Key` validada en todas las mutaciones críticas de dinero y colas.
- [x] **Subida de Archivos:** Aislamiento total mediante Presigned URLs temporales en Cloudflare R2 / S3.
