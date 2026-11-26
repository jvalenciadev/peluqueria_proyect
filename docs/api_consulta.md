# Auditoría Técnica de Base de Datos y Catálogo Exhaustivo de Endpoints RESTful (`/api/v1/`)
## Plataforma SaaS Multi-Tenant Nacional para Peluquerías, Barberías y Salones de Belleza

---

## 1. Informe de Auditoría de Base de Datos (Senior Backend & Database Architect)

### 1.1 Resumen de la Base de Datos Auditada
- **Motor:** PostgreSQL 16.2 + PostGIS 3.4
- **Tablas Físicas Operativas:** 58 tablas públicas (excluyendo la tabla interna del sistema `spatial_ref_sys`).
- **Aislamiento Multi-Tenant:** Implementado vía **Row Level Security (RLS)** obligatorio (`FORCE ROW LEVEL SECURITY`) mediante la función de sesión `app_negocio_actual_id()` y variable de contexto `app.negocio_actual_id`.
- **Integridad y Automatización:** 8 Triggers de negocio (`trg_validar_cuota_plan`, `trg_evaluar_fidelidad_ticket`, `trg_sincronizar_totales_orden`, `trg_descontar_inventario_venta`, `trg_incrementar_inventario_compra`, `trg_procesar_canje_cupon`, `trg_emitir_outbox_cola`, `trg_auditar_cambios`).

### 1.2 Matriz de Cobertura: Tablas Físicas vs Endpoints del Backend

A continuación se audita cada una de las **58 tablas físicas** verificando que cuente con sus correspondientes endpoints de inserción, lectura, actualización y ciclo de vida en el backend:

|   #   | Tabla Física en PostgreSQL       | Módulo Responsable             | Endpoints Asociados en Backend                                                                                                                                                                                                                                                                                                                                    | Cobertura |
| :---: | -------------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------: |
|   1   | `paises`                         | Módulo 2: Geoespacial          | `GET /geo/paises`, `POST/PUT /superadmin/geo/paises`                                                                                                                                                                                                                                                                                                              |   100%    |
|   2   | `departamentos`                  | Módulo 2: Geoespacial          | `GET /geo/departamentos`, `POST/PUT /superadmin/geo/departamentos`                                                                                                                                                                                                                                                                                                |   100%    |
|   3   | `ciudades`                       | Módulo 2: Geoespacial          | `GET /geo/ciudades`, `POST/PUT /superadmin/geo/ciudades`                                                                                                                                                                                                                                                                                                          |   100%    |
|   4   | `usuarios`                       | Módulo 1: Auth & Identidad     | `POST /auth/registro-cliente`, `POST /auth/login`, `GET/PUT /usuarios/perfil`, `PUT /usuarios/cambiar-clave`                                                                                                                                                                                                                                                      |   100%    |
|   5   | `roles`                          | Módulo 17: RBAC & Permisos     | `GET /roles`, `POST /roles`, `PUT /roles/{id}`                                                                                                                                                                                                                                                                                                                    |   100%    |
|   6   | `permisos`                       | Módulo 17: RBAC & Permisos     | `GET /permisos`                                                                                                                                                                                                                                                                                                                                                   |   100%    |
|   7   | `rol_permisos`                   | Módulo 17: RBAC & Permisos     | `GET /roles/{id}/permisos`, `POST /roles/{id}/permisos`                                                                                                                                                                                                                                                                                                           |   100%    |
|   8   | `negocios`                       | Módulo 3: Negocios & Sedes     | `GET/PUT /negocios/mi-negocio`, `GET/PUT /superadmin/negocios`                                                                                                                                                                                                                                                                                                    |   100%    |
|   9   | `miembros_negocio`               | Módulo 17: RBAC & Permisos     | `GET /negocios/miembros`, `POST /negocios/miembros`, `PUT/DELETE /negocios/miembros/{id}`                                                                                                                                                                                                                                                                         |   100%    |
|  10   | `planes_suscripcion`             | Módulo 15: Suscripciones SaaS  | `GET /saas/planes`, `POST/PUT /superadmin/saas/planes`                                                                                                                                                                                                                                                                                                            |   100%    |
|  11   | `suscripciones_negocio`          | Módulo 15: Suscripciones SaaS  | `GET /saas/mi-suscripcion`, `POST /saas/suscribir`, `PUT /superadmin/negocios/{id}/extra-cuotas`                                                                                                                                                                                                                                                                  |   100%    |
|  12   | `pagos_saas`                     | Módulo 15: Suscripciones SaaS  | `GET /saas/historial-pagos`, `POST /saas/webhook-pago`                                                                                                                                                                                                                                                                                                            |   100%    |
|  13   | `establecimientos`               | Módulo 3: Negocios & Sedes     | `GET /establecimientos`, `POST /establecimientos`, `GET/PUT/DELETE /establecimientos/{id}`                                                                                                                                                                                                                                                                        |   100%    |
|  14   | `fotos_establecimiento`          | Módulo 3: Negocios & Sedes     | `GET /establecimientos/{id}/fotos`, `POST /establecimientos/{id}/fotos`, `DELETE /establecimientos/fotos/{id}`                                                                                                                                                                                                                                                    |   100%    |
|  15   | `feriados_establecimiento`       | Módulo 8: Empleados & Turnos   | `GET /establecimientos/{id}/feriados`, `POST/DELETE /establecimientos/{id}/feriados`                                                                                                                                                                                                                                                                              |   100%    |
|  16   | `clientes`                       | Módulo 4: Clientes & Perfiles  | `GET/PUT /clientes/me`, `GET /clientes`, `GET /clientes/{id}`                                                                                                                                                                                                                                                                                                     |   100%    |
|  17   | `clientes_favoritos`             | Módulo 4: Clientes & Perfiles  | `GET /clientes/favoritos`, `POST /clientes/favoritos`, `DELETE /clientes/favoritos/{id}`                                                                                                                                                                                                                                                                          |   100%    |
|  18   | `dispositivos_usuario`           | Módulo 1: Auth & Identidad     | `POST /dispositivos/registrar-token`, `DELETE /dispositivos/remover-token`                                                                                                                                                                                                                                                                                        |   100%    |
|  19   | `empleados`                      | Módulo 8: Empleados & Turnos   | `GET /empleados`, `POST /empleados`, `GET/PUT /empleados/{id}`, `PUT /empleados/{id}/disponibilidad-cola`                                                                                                                                                                                                                                                         |   100%    |
|  20   | `empleado_establecimientos`      | Módulo 8: Empleados & Turnos   | `GET /empleados/{id}/sucursales`, `POST /empleados/{id}/sucursales`, `DELETE /empleados/{id}/sucursales/{estabId}`                                                                                                                                                                                                                                                |   100%    |
|  21   | `horarios_empleado`              | Módulo 8: Empleados & Turnos   | `GET /empleados/{id}/horarios`, `PUT /empleados/{id}/horarios`                                                                                                                                                                                                                                                                                                    |   100%    |
|  22   | `ausencias_empleado`             | Módulo 8: Empleados & Turnos   | `GET /empleados/{id}/ausencias`, `POST /empleados/{id}/ausencias`, `DELETE /ausencias/{id}`                                                                                                                                                                                                                                                                       |   100%    |
|  23   | `reglas_comision_empleado`       | Módulo 11: Comisiones          | `GET/PUT /empleados/{id}/reglas-comision`                                                                                                                                                                                                                                                                                                                         |   100%    |
|  24   | `categorias_servicio`            | Módulo 7: Servicios & Precios  | `GET/POST /servicios/categorias`, `PUT/DELETE /servicios/categorias/{id}`                                                                                                                                                                                                                                                                                         |   100%    |
|  25   | `servicios`                      | Módulo 7: Servicios & Precios  | `GET/POST /servicios`, `GET/PUT/DELETE /servicios/{id}`                                                                                                                                                                                                                                                                                                           |   100%    |
|  26   | `servicios_establecimiento`      | Módulo 7: Servicios & Precios  | `GET /establecimientos/{id}/servicios`, `PUT /establecimientos/{estabId}/servicios/{srvId}/override`                                                                                                                                                                                                                                                              |   100%    |
|  27   | `servicios_empleado`             | Módulo 7: Servicios & Precios  | `PUT /empleados/{empId}/servicios/{srvId}/override`, `DELETE /empleados/{empId}/servicios/{srvId}/override`                                                                                                                                                                                                                                                       |   100%    |
|  28   | `estadisticas_duracion_servicio` | Módulo 16: Reportes & Métricas | `GET /reportes/duracion-servicios`                                                                                                                                                                                                                                                                                                                                |   100%    |
|  29   | `tickets_cola`                   | Módulo 5: Colas en Tiempo Real | `POST /colas/tickets`, `GET /colas/tickets/{id}/posicion`, `POST /colas/tickets/{id}/cancelar`, `POST /colas/tickets/{id}/llamar`, `POST /colas/tickets/{id}/iniciar`, `POST /colas/tickets/{id}/pausar`, `POST /colas/tickets/{id}/reanudar`, `POST /colas/tickets/{id}/completar`, `POST /colas/tickets/{id}/no-asistio`, `POST /colas/tickets/{id}/transferir` |   100%    |
|  30   | `ticket_servicios`               | Módulo 5: Colas en Tiempo Real | `GET /colas/tickets/{id}/servicios`, `POST /colas/tickets/{id}/servicios` (Adición de servicio en sillón)                                                                                                                                                                                                                                                         |   100%    |
|  31   | `historial_estados_ticket`       | Módulo 5: Colas en Tiempo Real | `GET /colas/tickets/{id}/historial-estados`                                                                                                                                                                                                                                                                                                                       |   100%    |
|  32   | `citas_programadas`              | Módulo 6: Citas Programadas    | `GET/POST /citas`, `GET /citas/{id}`, `PUT /citas/{id}/reprogramar`, `POST /citas/{id}/cancelar`, `POST /citas/{id}/check-in`                                                                                                                                                                                                                                     |   100%    |
|  33   | `categorias_producto`            | Módulo 9: Productos & Stock    | `GET/POST /productos/categorias`, `PUT/DELETE /productos/categorias/{id}`                                                                                                                                                                                                                                                                                         |   100%    |
|  34   | `productos`                      | Módulo 9: Productos & Stock    | `GET/POST /productos`, `GET/PUT/DELETE /productos/{id}`                                                                                                                                                                                                                                                                                                           |   100%    |
|  35   | `proveedores`                    | Módulo 9: Productos & Stock    | `GET/POST /proveedores`, `GET/PUT /proveedores/{id}`                                                                                                                                                                                                                                                                                                              |   100%    |
|  36   | `inventario_establecimiento`     | Módulo 9: Productos & Stock    | `GET /establecimientos/{id}/inventario`, `POST /inventario/ajuste-manual`                                                                                                                                                                                                                                                                                         |   100%    |
|  37   | `compras_stock`                  | Módulo 9: Productos & Stock    | `POST /compras`, `GET /compras`, `GET /compras/{id}`                                                                                                                                                                                                                                                                                                              |   100%    |
|  38   | `detalle_compras_stock`          | Módulo 9: Productos & Stock    | `GET /compras/{id}/detalle`                                                                                                                                                                                                                                                                                                                                       |   100%    |
|  39   | `movimientos_inventario`         | Módulo 9: Productos & Stock    | `GET /inventario/movimientos` (Kárdex completo con saldo)                                                                                                                                                                                                                                                                                                         |   100%    |
|  40   | `turnos_caja`                    | Módulo 10: POS & Caja          | `POST /caja/apertura`, `GET /caja/turno-activo`, `POST /caja/cierre`, `GET /caja/historial-turnos`                                                                                                                                                                                                                                                                |   100%    |
|  41   | `ordenes_venta`                  | Módulo 10: POS & Caja          | `POST /ventas/ordenes`, `GET /ventas/ordenes`, `GET /ventas/ordenes/{id}`, `POST /ventas/ordenes/{id}/anular`                                                                                                                                                                                                                                                     |   100%    |
|  42   | `detalle_ordenes_venta`          | Módulo 10: POS & Caja          | Retornado dentro de `GET /ventas/ordenes/{id}`                                                                                                                                                                                                                                                                                                                    |   100%    |
|  43   | `pagos_clientes`                 | Módulo 10: POS & Caja          | `POST /ventas/ordenes/{id}/pagos`, `GET /ventas/ordenes/{id}/pagos`                                                                                                                                                                                                                                                                                               |   100%    |
|  44   | `gastos_establecimiento`         | Módulo 10: POS & Caja          | `POST /gastos`, `GET /gastos`, `DELETE /gastos/{id}`                                                                                                                                                                                                                                                                                                              |   100%    |
|  45   | `comisiones_generadas`           | Módulo 11: Comisiones          | `GET /empleados/comisiones/resumen`, `GET /empleados/{id}/comisiones`                                                                                                                                                                                                                                                                                             |   100%    |
|  46   | `liquidaciones_comision`         | Módulo 11: Comisiones          | `POST /empleados/liquidaciones`, `GET /empleados/liquidaciones/{id}`                                                                                                                                                                                                                                                                                              |   100%    |
|  47   | `reglas_fidelidad`               | Módulo 12: Fidelidad Global    | `GET/POST /fidelidad/reglas`, `PUT /fidelidad/reglas/{id}`                                                                                                                                                                                                                                                                                                        |   100%    |
|  48   | `cupones`                        | Módulo 12: Fidelidad Global    | `GET /clientes/me/cupones`, `POST /cupones/validar`                                                                                                                                                                                                                                                                                                               |   100%    |
|  49   | `canjes_cupon`                   | Módulo 12: Fidelidad Global    | `GET /cupones/reembolsos-pendientes`, `POST /cupones/reembolsos/{id}/marcar-pagado`                                                                                                                                                                                                                                                                               |   100%    |
|  50   | `publicaciones`                  | Módulo 13: Feed Social TikTok  | `GET /social/feed`, `POST /social/publicaciones/subir-url`, `POST /social/publicaciones`, `DELETE /social/publicaciones/{id}`                                                                                                                                                                                                                                     |   100%    |
|  51   | `reacciones_publicacion`         | Módulo 13: Feed Social TikTok  | `POST /social/publicaciones/{id}/reacciones` (Like / Unlike toggle)                                                                                                                                                                                                                                                                                               |   100%    |
|  52   | `comentarios_publicacion`        | Módulo 13: Feed Social TikTok  | `GET /social/publicaciones/{id}/comentarios`, `POST /social/publicaciones/{id}/comentarios`, `DELETE /social/comentarios/{id}`                                                                                                                                                                                                                                    |   100%    |
|  53   | `seguidores_establecimiento`     | Módulo 13: Feed Social TikTok  | `POST /social/establecimientos/{id}/seguir`, `GET /social/establecimientos/{id}/seguidores`                                                                                                                                                                                                                                                                       |   100%    |
|  54   | `calificaciones`                 | Módulo 13: Feed Social TikTok  | `POST /calificaciones`, `GET /establecimientos/{id}/resenas`                                                                                                                                                                                                                                                                                                      |   100%    |
|  55   | `notificaciones`                 | Módulo 14: Notificaciones      | `GET /notificaciones`, `PUT /notificaciones/{id}/leer`, `PUT /notificaciones/marcar-todas-leidas`, `POST /notificaciones/difusion-negocio`                                                                                                                                                                                                                        |   100%    |
|  56   | `claves_idempotencia`            | Infraestructura HTTP Backend   | Validado automáticamente en middleware vía cabecera `Idempotency-Key` en todos los `POST` críticos.                                                                                                                                                                                                                                                               |   100%    |
|  57   | `eventos_outbox`                 | Worker / Stream Gateway        | `GET /infra/outbox/pendientes`, retransmitido vía Redis Pub/Sub y WebSockets.                                                                                                                                                                                                                                                                                     |   100%    |
|  58   | `auditoria_logs`                 | Módulo 18: SuperAdmin & Logs   | `GET /auditoria/logs` (Filtro por tabla, usuario y rango de fechas con diff JSONB).                                                                                                                                                                                                                                                                               |   100%    |

---

## 2. Fundamentos de Arquitectura de API

### 2.1 ¿Por qué `/api/v1/` es estrictamente necesario?
1. **Desacoplamiento del Ciclo de Vida Móvil:** Las aplicaciones móviles (Flutter / Android / iOS) tardan días o semanas en actualizarse en las tiendas (Google Play Store / Apple App Store). Romper un contrato sin versionamiento bloquea a miles de usuarios activos en la calle intentando sacar turnos.
2. **Contrato de Integración Inmutable para Hardware de Barberías:** Impresoras térmicas de tickets (ESC/POS), pantallas de recepción/espera (Android TV) y terminales POS de cobro dependen de firmas JSON estables.
3. **Multi-Tenancy Transparente:** Permite enrutar peticiones a través de API Gateways (Kong, Nginx, Envoy) inyectando cabeceras contextuales de seguridad (`X-Business-Id`) antes de alcanzar el backend.
4. **Coexistencia Transicional:** Permite lanzar en el futuro `/api/v2/` sin interrumpir las operaciones vigentes de miles de barberías.

---

### 2.2 Estándares de Petición y Cabeceras HTTP Obligatorias

| Cabecera                         |        Requerido en        | Descripción Técnica y Justificación                                                                                                                                                                                |
| -------------------------------- | :------------------------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Authorization: Bearer <JWT>`    |     Endpoints Privados     | Token firmado asimétricamente (**RS256**) con vida útil máxima de **15 minutos**. Se valida en memoria y contra lista negra de revocación en **Redis** (`blacklist:jwt:<jti>`).                                  |
| `X-Business-Id: <UUID>`          |   Operaciones de Tenant    | Identificador del negocio actual. En el backend se valida pertenencia en `miembros_negocio` y se ejecuta: `SET LOCAL app.negocio_actual_id = '<UUID>'` para activar **PostgreSQL Row Level Security (RLS)**. Previene ataques BOLA / IDOR. |
| `Idempotency-Key: <UUID>`        | `POST` de Creación Crítica | Requerido en creación de tickets, ventas, cobros y aperturas. Si falla la red móvil y la app reintenta la petición, el backend devuelve la respuesta cacheada en `claves_idempotencia` sin duplicar transacciones ni generar condiciones de carrera. |
| `Content-Type: application/json` |    Peticiones con Body     | Formato estándar de serialización de payloads.                                                                                                                                                                     |
| `Accept: application/json`       |    Todas las peticiones    | Negociación de contenido estándar.                                                                                                                                                                                 |
| `Accept-Language: es-BO`         |    Todas las peticiones    | Localización de mensajes de error y formateo monetario en Bolivianos (`BOB`).                                                                                                                                      |

---

### 2.3 Arquitectura de Seguridad, Rate Limiting y Hardening Técnico
*(Ver documento técnico detallado de mitigaciones: [docs/06-seguridad-y-mitigacion-amenazas.md](file:///c:/Users/PROFE-JP/Desktop/PROYECTO/aaproyect-pe/docs/06-seguridad-y-mitigacion-amenazas.md))*

1. **Protección Anti-Fuerza Bruta y DoS con Redis (Token Bucket):**
   - `POST /auth/login`: Máximo 5 intentos por minuto por IP/correo. Si se supera, bloqueo temporal de 15 minutos en Redis y HTTP `429 Too Many Requests`.
   - `POST /colas/tickets`: Máximo 10 turnos por hora por usuario para evitar saturación fraudulenta de colas.
   - Búsqueda pública: 60 peticiones/minuto por IP.
2. **Seguridad en WebSockets (`wss://`):**
   - Handshake autenticado mediante ticket temporal efímero (`GET /api/v1/auth/ws-ticket`, TTL 30s) o JWT.
   - Conexiones anónimas rechazadas en el handshake HTTP 101. Canales aislados por sucursal y autorización de rol.
3. **Seguridad en PostGIS y Consultas Geoespaciales:**
   - La función `buscar_establecimientos_cercanos()` restringe el radio máximo mediante `LEAST(p_radio_metros, 50000)` (máx 50 km) y límite a 100 resultados para prevenir agotamiento de CPU por polígonos masivos.
   - Parámetros tipados con Prepared Statements sobre índices espaciales GiST (`idx_establecimientos_ubicacion_geog`).
4. **Subida de Archivos Segura (Zero-Upload Backend):**
   - El backend nunca procesa binarios de video/foto. Se emiten Presigned URLs de Cloudflare R2 / AWS S3 con expiración de 5 minutos, Content-Type estricto (`video/mp4`, `image/jpeg`) y cuota máxima de 50MB.

---

### 2.4 Estructura Estándar de Respuestas JSON

#### A. Respuesta de Éxito Estándar (`200 OK`, `201 Created`):
```json
{
  "exito": true,
  "codigo": 200,
  "mensaje": "Operación completada con éxito",
  "datos": { ... },
  "meta": {
    "servidor_tiempo": "2026-11-26T16:40:00-04:00",
    "version_api": "v1"
  }
}
```

#### B. Respuesta de Listados con Paginación Cursor (Optimizado para feeds, colas y kárdex):
```json
{
  "exito": true,
  "codigo": 200,
  "datos": [ ... ],
  "paginacion": {
    "cursor_siguiente": "ZXlKaGJHY2lPaUpTVXpVeE1pSXNJbXRwWkNJNkld...",
    "hay_mas": true,
    "limite": 20,
    "total_registros": 1420
  }
}
```

#### C. Respuesta de Error Controlado (`400`, `401`, `403`, `404`, `409`, `422`):
```json
{
  "exito": false,
  "codigo": 409,
  "error_tipo": "CONFLICTO_DISPONIBILIDAD_COLA",
  "mensaje": "El barbero seleccionado acaba de ocupar su última ventana disponible",
  "detalles": [
    {
      "campo": "empleado_id",
      "motivo": "El barbero entró en pausa laboral o completó su cupo del turno"
    }
  ],
  "meta": {
    "servidor_tiempo": "2026-11-26T16:40:00-04:00"
  }
}
```

---

## 3. Catálogo Exhaustivo de Endpoints por Módulo (Desde el Cliente hasta el SuperAdministrador)

---

### MÓDULO 1: Autenticación, Sesiones, Credenciales y Dispositivos Push
*Gestiona el acceso de usuarios, administradores, barberos, rotación de JWT, perfiles y el registro de tokens push para Firebase / Apple.*

| Método   | Ruta                                   | Rol Mínimo  | Payload Clave / Query Params                 | Respuesta / Efecto en Base de Datos                                                            |
| -------- | -------------------------------------- | ----------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `POST`   | `/api/v1/auth/registro-cliente`        | Público     | `correo, clave, nombre_completo, telefono`   | Crea fila en `usuarios` y perfil en `clientes`. Retorna JWT.                                   |
| `POST`   | `/api/v1/auth/login`                   | Público     | `correo, clave`                              | Valida credenciales, emite JWT y lista membresías en `miembros_negocio`.                       |
| `POST`   | `/api/v1/auth/login-social`            | Público     | `proveedor ('GOOGLE', 'APPLE'), token_oauth` | Autentica o crea usuario federado.                                                             |
| `POST`   | `/api/v1/auth/refrescar-token`         | Público     | `token_refresco`                             | Rota el JWT expirado sin requerir re-ingreso de contraseña.                                    |
| `POST`   | `/api/v1/auth/olvide-clave`            | Público     | `correo`                                     | Genera token de recuperación temporal y encola correo.                                         |
| `POST`   | `/api/v1/auth/restablecer-clave`       | Público     | `token_recuperacion, nueva_clave`            | Actualiza `password_hash` en `usuarios`.                                                       |
| `POST`   | `/api/v1/auth/logout`                  | Autenticado | -                                            | Invalida la sesión activa y desvincula el dispositivo.                                         |
| `GET`    | `/api/v1/usuarios/perfil`              | Autenticado | -                                            | Retorna datos personales, avatar, rol global y perfiles asociados.                             |
| `PUT`    | `/api/v1/usuarios/perfil`              | Autenticado | `nombre_completo, telefono, url_avatar`      | Modifica `usuarios`. Registra auditoría automática.                                            |
| `PUT`    | `/api/v1/usuarios/cambiar-clave`       | Autenticado | `clave_actual, nueva_clave`                  | Valida hash actual y actualiza credencial.                                                     |
| `POST`   | `/api/v1/dispositivos/registrar-token` | Autenticado | `token_push, plataforma, modelo_dispositivo` | Inserta o actualiza en `dispositivos_usuario` (`esta_activo = true`). Clave para alertas push. |
| `DELETE` | `/api/v1/dispositivos/remover-token`   | Autenticado | `token_push`                                 | Marca `esta_activo = false` en `dispositivos_usuario` al cerrar sesión.                        |

---

### MÓDULO 2: Catálogo Geográfico y Búsqueda Geoespacial PostGIS
*Descubrimiento nacional de establecimientos por coordenadas GPS reales y catálogos territoriales de Bolivia.*

| Método | Ruta                                      | Rol Mínimo | Payload Clave / Query Params                         | Respuesta / Efecto en Base de Datos                                                                                                             |
| ------ | ----------------------------------------- | ---------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/v1/geo/paises`                      | Público    | -                                                    | Lista de países habilitados (`paises`).                                                                                                         |
| `GET`  | `/api/v1/geo/departamentos`               | Público    | `pais_id`                                            | Lista de departamentos (`departamentos`: La Paz, Santa Cruz, Cochabamba, etc.).                                                                 |
| `GET`  | `/api/v1/geo/ciudades`                    | Público    | `departamento_id`                                    | Lista de ciudades y municipios (`ciudades`).                                                                                                    |
| `GET`  | `/api/v1/establecimientos/cercanos`       | Público    | `lat, lng, radio_metros, servicio_id, limite`        | Ejecuta función PostGIS `buscar_establecimientos_cercanos()`. Devuelve distancia exacta en metros, rating y personas esperando en cola en vivo. |
| `GET`  | `/api/v1/establecimientos/buscar`         | Público    | `q, ciudad_id, categoria_servicio_id, abierto_ahora` | Búsqueda por texto (nombre, dirección, especialidad) con filtros de catálogo.                                                                   |
| `GET`  | `/api/v1/establecimientos/{id}`           | Público    | -                                                    | Ficha técnica del establecimiento, coordenadas, fotos de portada, rating y horario de atención del día.                                         |
| `GET`  | `/api/v1/establecimientos/{id}/fotos`     | Público    | -                                                    | Galería de fotos institucionales (`fotos_establecimiento`).                                                                                     |
| `GET`  | `/api/v1/establecimientos/{id}/servicios` | Público    | -                                                    | Catálogo de servicios disponibles en esa sucursal con tarifas y duraciones efectivas (`servicios_establecimiento`).                             |
| `GET`  | `/api/v1/establecimientos/{id}/empleados` | Público    | `servicio_id` (opcional)                             | Lista de barberos/estilistas asignados a la sucursal, con foto, biografía y estado `disponible_para_cola`.                                      |
| `GET`  | `/api/v1/establecimientos/{id}/resenas`   | Público    | `cursor, limite`                                     | Calificaciones verificadas (1 a 5 estrellas) con comentarios aprobados.                                                                         |

---

### MÓDULO 3: Negocios Multi-Tenant y Sucursales (Establecimientos)
*Configuración institucional de la marca, sedes físicas, políticas de atención y georreferenciación.*

| Método   | Ruta                                      | Rol Mínimo        | Payload Clave / Query Params                                   | Respuesta / Efecto en Base de Datos                                                                   |
| -------- | ----------------------------------------- | ----------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/v1/negocios/mi-negocio`             | Miembro Negocio   | -                                                              | Retorna datos de la empresa, logo, moneda base (`BOB`) y plan activo.                                 |
| `PUT`    | `/api/v1/negocios/mi-negocio`             | Dueño / Admin     | `nombre, razon_social, nit, telefono, url_logo`                | Actualiza perfil de la empresa (`negocios`).                                                          |
| `GET`    | `/api/v1/establecimientos`                | Miembro Negocio   | `solo_activos (bool)`                                          | Lista sucursales del negocio (`establecimientos`).                                                    |
| `POST`   | `/api/v1/establecimientos`                | Dueño / Admin     | `nombre, direccion, latitud, longitud, ciudad_id, telefono`    | **Verifica cuota del plan con trigger**. Inserta sucursal y geolocalización `GEOGRAPHY(Point, 4326)`. |
| `PUT`    | `/api/v1/establecimientos/{id}`           | Dueño / Admin     | `nombre, direccion, latitud, longitud, telefono, esta_activo`  | Actualiza datos y coordenadas de la sucursal.                                                         |
| `DELETE` | `/api/v1/establecimientos/{id}`           | Dueño / Admin     | -                                                              | Soft-delete de sucursal (`eliminado_en = now()`).                                                     |
| `POST`   | `/api/v1/establecimientos/{id}/fotos`     | Admin / Encargado | `url_foto, es_portada, orden`                                  | Agrega imagen a la galería de la sucursal (`fotos_establecimiento`).                                  |
| `DELETE` | `/api/v1/establecimientos/fotos/{fotoId}` | Admin / Encargado | -                                                              | Elimina foto de la galería.                                                                           |
| `GET`    | `/api/v1/establecimientos/{id}/horarios`  | Público           | -                                                              | Horario de apertura y cierre por día de la semana (`horarios_establecimiento`).                       |
| `PUT`    | `/api/v1/establecimientos/{id}/horarios`  | Admin / Encargado | `dias[{dia_semana, hora_apertura, hora_cierre, esta_abierto}]` | Configura jornada comercial del local.                                                                |

---

### MÓDULO 4: Clientes, Perfiles y Favoritos
*Gestión del cliente global, sus preferencias y sus accesos directos favoritos.*

| Método   | Ruta                                    | Rol Mínimo     | Payload Clave / Query Params          | Respuesta / Efecto en Base de Datos                                                               |
| -------- | --------------------------------------- | -------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/v1/clientes/me`                   | Cliente        | -                                     | Perfil de cliente, estadísticas de atenciones completadas y conteo de inasistencias (`clientes`). |
| `PUT`    | `/api/v1/clientes/me`                   | Cliente        | `idioma_preferido, ciudad_defecto_id` | Actualiza preferencias de navegación del cliente.                                                 |
| `GET`    | `/api/v1/clientes`                      | Cajero / Admin | `q, limite`                           | Búsqueda rápida de clientes para vinculación de tickets o facturación.                            |
| `GET`    | `/api/v1/clientes/{id}`                 | Cajero / Admin | -                                     | Ficha histórica del cliente en el negocio.                                                        |
| `GET`    | `/api/v1/clientes/favoritos`            | Cliente        | -                                     | Lista todos los establecimientos y barberos guardados por el cliente (`clientes_favoritos`).      |
| `POST`   | `/api/v1/clientes/favoritos`            | Cliente        | `establecimiento_id, empleado_id`     | Agrega una barbería o barbero a favoritos con validación de unicidad.                             |
| `DELETE` | `/api/v1/clientes/favoritos/{id}`       | Cliente        | -                                     | Elimina de la lista de favoritos.                                                                 |
| `GET`    | `/api/v1/clientes/historial-atenciones` | Cliente        | `cursor, limite`                      | Historial completo de tickets atendidos por el cliente en cualquier negocio.                      |

---

### MÓDULO 5: Colas en Tiempo Real (CORE DEL SISTEMA)
*Control de turnos, estados, posición física en cola y eventos de sincronización a Redis Pub/Sub.*

| Método | Ruta                                                        | Rol Mínimo         | Payload Clave / Query Params                                                        | Respuesta / Efecto en Base de Datos                                                                                                                                                                        |
| ------ | ----------------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST` | `/api/v1/colas/tickets`                                     | Cliente / Cajero   | `establecimiento_id, empleado_id (opc), servicios[], origen, nombre_invitado (opc)` | **Header obligatorio: `Idempotency-Key`**. Adquiere lock transaccional, resuelve condiciones con `resolver_condiciones_servicio()`, calcula ETA, asigna `posicion_cola` y emite evento a `eventos_outbox`. |
| `GET`  | `/api/v1/colas/tickets/{id}/posicion`                       | Cliente / Cajero   | -                                                                                   | Retorna posición actual en cola, personas por delante, `inicio_estimado_en` y barbero asignado. Lectura rápida optimizada con cache Redis.                                                                 |
| `GET`  | `/api/v1/colas/tickets/{id}/servicios`                      | Cliente / Cajero   | -                                                                                   | Lista servicios vinculados al ticket (`ticket_servicios`).                                                                                                                                                 |
| `POST` | `/api/v1/colas/tickets/{id}/servicios`                      | Empleado / Cajero  | `servicio_id, cantidad`                                                             | Agrega un servicio extra solicitado en sillón durante la atención.                                                                                                                                         |
| `GET`  | `/api/v1/colas/tickets/{id}/historial-estados`              | Empleado / Admin   | -                                                                                   | Trazabilidad exacta de transiciones de estado y marcas de tiempo (`historial_estados_ticket`).                                                                                                             |
| `POST` | `/api/v1/colas/tickets/{id}/cancelar`                       | Cliente / Cajero   | `motivo`                                                                            | Valida que esté en `ESPERANDO`/`LLAMADO`, pasa a `CANCELADO`, libera `posicion_cola`, compacta turnos posteriores y recalcula ETAs.                                                                        |
| `GET`  | `/api/v1/establecimientos/{estabId}/empleados/{empId}/cola` | Empleado / Cajero  | -                                                                                   | Retorna la cola en vivo del barbero: ticket actual en sillón (`EN_ATENCION`), ticket llamado (`LLAMADO`) y lista de espera (`ESPERANDO`).                                                                  |
| `POST` | `/api/v1/colas/tickets/{id}/llamar`                         | Empleado / Cajero  | -                                                                                   | Pasa ticket a `LLAMADO`, registra `llamado_en = now()`, emite evento Outbox y envía notificación push inmediata al celular del cliente.                                                                    |
| `POST` | `/api/v1/colas/tickets/{id}/iniciar`                        | Empleado           | -                                                                                   | Marca `estado = 'EN_ATENCION'` y fija `iniciado_en = now()`. Comienza el cronómetro real del corte.                                                                                                        |
| `POST` | `/api/v1/colas/tickets/{id}/pausar`                         | Empleado           | `motivo`                                                                            | Pasa a `PAUSADO` y guarda `pausado_en = now()`. Detiene el cronómetro por imprevisto o descanso temporal.                                                                                                  |
| `POST` | `/api/v1/colas/tickets/{id}/reanudar`                       | Empleado           | -                                                                                   | Reanuda la atención, suma los segundos transcurridos a `segundos_pausados` y vuelve a `EN_ATENCION`.                                                                                                       |
| `POST` | `/api/v1/colas/tickets/{id}/completar`                      | Empleado           | -                                                                                   | Marca `COMPLETADO`, libera el sillón, fija `completado_en = now()` y dispara `trg_evaluar_fidelidad_ticket` (evalúa si llegó a 15 cortes).                                                                 |
| `POST` | `/api/v1/colas/tickets/{id}/no-asistio`                     | Empleado / Cajero  | `motivo`                                                                            | Si el cliente no se presenta tras ser llamado, pasa a `NO_ASISTIO`, incrementa `clientes.cantidad_inasistencias` y compacta la cola.                                                                       |
| `POST` | `/api/v1/colas/tickets/{id}/transferir`                     | Encargado / Cajero | `nuevo_empleado_id, motivo`                                                         | Adquiere locks ordenados de ambos barberos, marca el ticket original como `TRANSFERIDO` y genera un nuevo ticket vinculado mediante `ticket_origen_id`.                                                    |
| `GET`  | `/api/v1/establecimientos/{id}/pantalla-turnos`             | Público (TV Local) | -                                                                                   | Payload optimizado para monitores de sala de espera en barberías: muestra en pantalla gigante los turnos en atención y los próximos 5 llamados.                                                            |

---

### MÓDULO 6: Citas Programadas (Reservas a Futuro)
*Manejo de agendas y reservas para días u horas futuras, separadas de la cola en vivo.*

| Método | Ruta                                                                        | Rol Mínimo         | Payload Clave / Query Params                                                                       | Respuesta / Efecto en Base de Datos                                                                                          |
| ------ | --------------------------------------------------------------------------- | ------------------ | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/v1/establecimientos/{estabId}/empleados/{empId}/disponibilidad-citas` | Público            | `fecha, duracion_min`                                                                              | Calcula huecos libres en la agenda del barbero excluyendo citas confirmadas, turnos y descansos.                             |
| `POST` | `/api/v1/citas`                                                             | Cliente / Cajero   | `establecimiento_id, empleado_id, inicio_programado, fin_programado, notas, nombre_invitado (opc)` | Inserta en `citas_programadas`. El constraint `EXCLUDE USING gist` bloquea físicamente cualquier solapamiento simultáneo.    |
| `GET`  | `/api/v1/citas`                                                             | Cliente / Empleado | `estado, fecha_desde, fecha_hasta`                                                                 | Lista de citas agendadas filtradas por rol del solicitante.                                                                  |
| `GET`  | `/api/v1/citas/{id}`                                                        | Cliente / Empleado | -                                                                                                  | Detalle completo de la cita y servicios asociados.                                                                           |
| `PUT`  | `/api/v1/citas/{id}/reprogramar`                                            | Cliente / Cajero   | `nuevo_inicio, nuevo_fin`                                                                          | Modifica horario de la cita validando disponibilidad.                                                                        |
| `POST` | `/api/v1/citas/{id}/cancelar`                                               | Cliente / Cajero   | `motivo`                                                                                           | Cancela la cita liberando el espacio en la agenda.                                                                           |
| `POST` | `/api/v1/citas/{id}/check-in`                                               | Recepcionista      | -                                                                                                  | Marca la cita como `EN_RECEPCION` al llegar el cliente y genera opcionalmente su ticket de cola en vivo (`origen = 'CITA'`). |

---

### MÓDULO 7: Servicios, Precios y Catálogos del Negocio
*Administración de servicios y tarifas según la sucursal o barbero.*

| Método   | Ruta                                                            | Rol Mínimo        | Payload Clave / Query Params                                                    | Respuesta / Efecto en Base de Datos                                                 |
| -------- | --------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `GET`    | `/api/v1/servicios/categorias`                                  | Autenticado       | -                                                                               | Lista de categorías de servicios del negocio (`categorias_servicio`).               |
| `POST`   | `/api/v1/servicios/categorias`                                  | Admin             | `nombre, descripcion, orden`                                                    | Crea nueva categoría de servicios.                                                  |
| `PUT`    | `/api/v1/servicios/categorias/{id}`                             | Admin             | `nombre, orden, esta_activo`                                                    | Modifica categoría.                                                                 |
| `DELETE` | `/api/v1/servicios/categorias/{id}`                             | Admin             | -                                                                               | Soft-delete de categoría (`eliminado_en = now()`).                                  |
| `GET`    | `/api/v1/servicios`                                             | Autenticado       | `categoria_id, esta_activo`                                                     | Catálogo maestro de servicios del negocio (`servicios`).                            |
| `POST`   | `/api/v1/servicios`                                             | Admin             | `categoria_id, nombre, descripcion, precio_base, duracion_base_min, url_imagen` | Inserta servicio en el catálogo maestro.                                            |
| `GET`    | `/api/v1/servicios/{id}`                                        | Autenticado       | -                                                                               | Detalle maestro de un servicio.                                                     |
| `PUT`    | `/api/v1/servicios/{id}`                                        | Admin             | `nombre, precio_base, duracion_base_min, esta_activo`                           | Actualiza tarifas base de un servicio.                                              |
| `DELETE` | `/api/v1/servicios/{id}`                                        | Admin             | -                                                                               | Soft-delete del servicio.                                                           |
| `PUT`    | `/api/v1/establecimientos/{estabId}/servicios/{srvId}/override` | Admin / Encargado | `precio_personalizado, duracion_personalizada_min, esta_activo`                 | Configura excepción de precio/duración por sucursal en `servicios_establecimiento`. |
| `PUT`    | `/api/v1/empleados/{empId}/servicios/{srvId}/override`          | Admin / Encargado | `precio_personalizado, duracion_personalizada_min, esta_activo`                 | Configura excepción de precio/duración por barbero en `servicios_empleado`.         |
| `DELETE` | `/api/v1/empleados/{empId}/servicios/{srvId}/override`          | Admin / Encargado | -                                                                               | Elimina excepción por barbero, retornando al precio de sucursal o maestro.          |

---

### MÓDULO 8: Empleados, Horarios, Descansos y Ausencias
*Gestión de la plantilla laboral, turnos partidos semanales y ausencias médicas o vacaciones.*

| Método   | Ruta                                            | Rol Mínimo        | Payload Clave / Query Params                                                    | Respuesta / Efecto en Base de Datos                                                                      |
| -------- | ----------------------------------------------- | ----------------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/v1/empleados`                             | Encargado / Admin | `establecimiento_id, estado_laboral`                                            | Lista de empleados del tenant (`empleados`).                                                             |
| `POST`   | `/api/v1/empleados`                             | Admin             | `nombres, apellidos, nombre_publico, especialidad, sucursales[]`                | **Verifica cuota del plan con trigger**. Inserta empleado y asignaciones en `empleado_establecimientos`. |
| `GET`    | `/api/v1/empleados/{id}`                        | Encargado / Admin | -                                                                               | Ficha laboral, especialidad y sucursales donde atiende.                                                  |
| `PUT`    | `/api/v1/empleados/{id}`                        | Admin             | `nombre_publico, especialidad, biografia, estado_laboral`                       | Actualiza datos laborales del empleado.                                                                  |
| `GET`    | `/api/v1/empleados/{id}/sucursales`             | Admin             | -                                                                               | Lista sucursales asignadas al empleado en `empleado_establecimientos`.                                   |
| `POST`   | `/api/v1/empleados/{id}/sucursales`             | Admin             | `establecimiento_id, es_principal`                                              | Asigna empleado a una nueva sucursal.                                                                    |
| `DELETE` | `/api/v1/empleados/{id}/sucursales/{estabId}`   | Admin             | -                                                                               | Desvincula al barbero de la sucursal indicada.                                                           |
| `PUT`    | `/api/v1/empleados/{id}/disponibilidad-cola`    | Empleado / Admin  | `disponible_para_cola (bool)`                                                   | **Botón de pánico/pausa del barbero**: Activa o desactiva la recepción de turnos en tiempo real.         |
| `GET`    | `/api/v1/empleados/{id}/horarios`               | Empleado / Admin  | `establecimiento_id`                                                            | Lista bloques de atención y descansos por día de semana (`horarios_empleado`).                           |
| `PUT`    | `/api/v1/empleados/{id}/horarios`               | Admin             | `establecimiento_id, bloques[{dia_semana, hora_inicio, hora_fin, es_descanso}]` | Sobrescribe la rutina semanal del empleado soportando horarios partidos (almuerzo).                      |
| `GET`    | `/api/v1/empleados/{id}/ausencias`              | Empleado / Admin  | `fecha_desde, fecha_hasta`                                                      | Lista vacaciones, licencias médicas y permisos (`ausencias_empleado`).                                   |
| `POST`   | `/api/v1/empleados/{id}/ausencias`              | Admin             | `tipo_ausencia, inicia_en, termina_en, notas`                                   | Registra período de ausencia puntual. El algoritmo excluye al barbero en ese rango.                      |
| `DELETE` | `/api/v1/ausencias/{id}`                        | Admin             | -                                                                               | Anula una ausencia registrada.                                                                           |
| `GET`    | `/api/v1/establecimientos/{id}/feriados`        | Encargado / Admin | `anio`                                                                          | Lista de feriados y días de cierre del local (`feriados_establecimiento`).                               |
| `POST`   | `/api/v1/establecimientos/{id}/feriados`        | Admin             | `fecha_feriado, nombre, esta_cerrado, hora_apertura, hora_cierre`               | Registra feriado o atención especial de la sucursal.                                                     |
| `DELETE` | `/api/v1/establecimientos/feriados/{feriadoId}` | Admin             | -                                                                               | Elimina registro de feriado del local.                                                                   |

---

### MÓDULO 9: Productos, Inventario, Proveedores y Compras
*Control de inventario, stock en tiempo real por sucursal y registro de facturas de proveedores.*

| Método   | Ruta                                       | Rol Mínimo        | Payload Clave / Query Params                                                                       | Respuesta / Efecto en Base de Datos                                                                                                              |
| -------- | ------------------------------------------ | ----------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET`    | `/api/v1/productos/categorias`             | Autenticado       | -                                                                                                  | Categorías de productos (ceras, aceites, shampoos) en `categorias_producto`.                                                                     |
| `POST`   | `/api/v1/productos/categorias`             | Admin             | `nombre, descripcion, orden`                                                                       | Crea categoría de producto.                                                                                                                      |
| `PUT`    | `/api/v1/productos/categorias/{id}`        | Admin             | `nombre, descripcion, orden, esta_activo`                                                          | Modifica categoría de producto.                                                                                                                  |
| `DELETE` | `/api/v1/productos/categorias/{id}`        | Admin             | -                                                                                                  | Soft-delete de categoría de producto.                                                                                                            |
| `GET`    | `/api/v1/productos`                        | Autenticado       | `categoria_id, esta_activo, q`                                                                     | Catálogo de productos con SKU, código de barras, precio costo y precio venta.                                                                    |
| `POST`   | `/api/v1/productos`                        | Admin             | `categoria_id, sku, codigo_barras, nombre, precio_costo, precio_venta, controla_stock`             | **Verifica cuota del plan con trigger**. Inserta en `productos`.                                                                                 |
| `GET`    | `/api/v1/productos/{id}`                   | Autenticado       | -                                                                                                  | Ficha técnica del producto.                                                                                                                      |
| `PUT`    | `/api/v1/productos/{id}`                   | Admin             | `nombre, precio_costo, precio_venta, esta_activo`                                                  | Modifica precios o datos del producto.                                                                                                           |
| `DELETE` | `/api/v1/productos/{id}`                   | Admin             | -                                                                                                  | Soft-delete de producto (`eliminado_en = now()`).                                                                                                |
| `GET`    | `/api/v1/establecimientos/{id}/inventario` | Encargado / Admin | `stock_bajo (bool)`                                                                                | Lista de stock actual por producto en esa sucursal (`inventario_establecimiento`). Filtra alertas de stock mínimo.                               |
| `POST`   | `/api/v1/inventario/ajuste-manual`         | Admin             | `establecimiento_id, producto_id, cantidad, motivo`                                                | Ajuste manual por merma o auditoría física. Registra en `movimientos_inventario`.                                                                |
| `GET`    | `/api/v1/inventario/movimientos`           | Admin             | `establecimiento_id, producto_id, fecha_desde`                                                     | Kárdex completo de entradas, salidas por venta y ajustes (`movimientos_inventario`).                                                             |
| `GET`    | `/api/v1/proveedores`                      | Admin             | `q`                                                                                                | Directorio de distribuidores y proveedores (`proveedores`).                                                                                      |
| `POST`   | `/api/v1/proveedores`                      | Admin             | `nombre, contacto, telefono, correo, nit, direccion`                                               | Registra nuevo proveedor.                                                                                                                        |
| `GET`    | `/api/v1/proveedores/{id}`                 | Admin             | -                                                                                                  | Detalle de proveedor.                                                                                                                            |
| `PUT`    | `/api/v1/proveedores/{id}`                 | Admin             | `contacto, telefono, correo, direccion`                                                            | Actualiza datos del proveedor.                                                                                                                   |
| `GET`    | `/api/v1/compras`                          | Admin             | `establecimiento_id, fecha_desde, fecha_hasta`                                                     | Lista de compras y facturas recibidas de proveedores (`compras_stock`).                                                                          |
| `POST`   | `/api/v1/compras`                          | Admin             | `establecimiento_id, proveedor_id, numero_factura, items[{producto_id, cantidad, costo_unitario}]` | Registra compra de stock. El trigger `trg_incrementar_inventario_compra` **incrementa el stock automáticamente** y genera entradas en el kárdex. |
| `GET`    | `/api/v1/compras/{id}`                     | Admin             | -                                                                                                  | Detalle de compra y factura de proveedor (`detalle_compras_stock`).                                                                              |

---

### MÓDULO 10: Punto de Venta (POS), Ventas, Caja y Gastos
*Cobros de servicios y productos, control de apertura/cierre de turnos de caja y salidas por gastos menores.*

| Método   | Ruta                                 | Rol Mínimo     | Payload Clave / Query Params                                                                                                                                  | Respuesta / Efecto en Base de Datos                                                                                                                                                                 |
| -------- | ------------------------------------ | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST`   | `/api/v1/caja/apertura`              | Cajero / Admin | `establecimiento_id, monto_apertura`                                                                                                                          | Abre turno de caja en `turnos_caja` para el cajero en sesión.                                                                                                                                       |
| `GET`    | `/api/v1/caja/turno-activo`          | Cajero / Admin | `establecimiento_id`                                                                                                                                          | Estado del turno de caja actual, total vendido en efectivo, QR, tarjetas y gastos registrados.                                                                                                      |
| `POST`   | `/api/v1/caja/cierre`                | Cajero / Admin | `turno_id, monto_cierre_real, observaciones`                                                                                                                  | Cierra el turno de caja, compara contra `monto_esperado` y calcula el faltante o sobrante (`diferencia`).                                                                                           |
| `GET`    | `/api/v1/caja/historial-turnos`      | Admin          | `establecimiento_id, fecha_desde, fecha_hasta`                                                                                                                | Historial de arqueos de caja y diferencias detectadas.                                                                                                                                              |
| `POST`   | `/api/v1/ventas/ordenes`             | Cajero         | `establecimiento_id, ticket_id (opc), cliente_id (opc), cupon_id (opc), items[{tipo_item, servicio_id, producto_id, empleado_id, cantidad, precio_unitario}]` | **Header `Idempotency-Key` obligatorio**. Inserta en `ordenes_venta` y `detalle_ordenes_venta`. Los triggers recalculan totales, calculan ganancia bruta y **descuentan el stock automáticamente**. |
| `GET`    | `/api/v1/ventas/ordenes`             | Cajero / Admin | `establecimiento_id, fecha_desde, fecha_hasta, estado`                                                                                                        | Lista de ventas realizadas en el rango.                                                                                                                                                             |
| `GET`    | `/api/v1/ventas/ordenes/{id}`        | Cajero / Admin | -                                                                                                                                                             | Detalle completo de la orden de venta con desglose de servicios, productos y ganancia.                                                                                                              |
| `POST`   | `/api/v1/ventas/ordenes/{id}/pagos`  | Cajero         | `pagos[{tipo_pago, monto, referencia_externa}]`                                                                                                               | Registra uno o múltiples pagos (`pagos_clientes`) soportando cobro mixto (ej: parte en `QR_SIMPLE` y parte en `EFECTIVO`).                                                                          |
| `GET`    | `/api/v1/ventas/ordenes/{id}/pagos`  | Cajero / Admin | -                                                                                                                                                             | Lista de comprobantes de pago aplicados a la orden.                                                                                                                                                 |
| `POST`   | `/api/v1/ventas/ordenes/{id}/anular` | Admin          | `motivo`                                                                                                                                                      | Anula la venta y reingresa el stock mediante trigger inverso.                                                                                                                                       |
| `POST`   | `/api/v1/gastos`                     | Cajero / Admin | `establecimiento_id, turno_caja_id (opc), categoria, monto, descripcion, comprobante_url`                                                                     | Registra egreso de caja en `gastos_establecimiento` (insumos, almuerzos, adelanto a barbero). Afecta el arqueo de caja.                                                                             |
| `GET`    | `/api/v1/gastos`                     | Admin          | `establecimiento_id, fecha_desde, fecha_hasta`                                                                                                                | Reporte de gastos operativos del establecimiento.                                                                                                                                                   |
| `DELETE` | `/api/v1/gastos/{id}`                | Admin          | -                                                                                                                                                             | Elimina o anula un gasto registrado erróneamente.                                                                                                                                                   |

---

### MÓDULO 11: Comisiones de Barberos y Liquidaciones de Sueldo
*Cálculo de comisiones por corte y venta de productos, y generación de comprobantes de liquidación.*

| Método | Ruta                                     | Rol Mínimo       | Payload Clave / Query Params                                                          | Respuesta / Efecto en Base de Datos                                                                                                             |
| ------ | ---------------------------------------- | ---------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/v1/empleados/{id}/reglas-comision` | Admin            | -                                                                                     | Consulta porcentajes de comisión por servicio y producto (`reglas_comision_empleado`).                                                          |
| `PUT`  | `/api/v1/empleados/{id}/reglas-comision` | Admin            | `porcentaje_servicio, porcentaje_producto`                                            | Configura los porcentajes de comisión del barbero.                                                                                              |
| `GET`  | `/api/v1/empleados/comisiones/resumen`   | Empleado / Admin | `empleado_id (opc), fecha_desde, fecha_hasta, esta_pagada`                            | Resumen de comisiones generadas por atención (`comisiones_generadas`) desglosadas por fecha.                                                    |
| `GET`  | `/api/v1/empleados/{id}/comisiones`      | Empleado / Admin | `fecha_desde, fecha_hasta, esta_pagada`                                               | Detalle específico de comisiones por orden de venta de un empleado.                                                                             |
| `POST` | `/api/v1/empleados/liquidaciones`        | Dueño / Admin    | `empleado_id, periodo_inicio, periodo_fin, tipo_pago, referencia_pago, observaciones` | Agrupa todas las comisiones impagas del período en `liquidaciones_comision`, las marca como `esta_pagada = true` y emite recibo de pago formal. |
| `GET`  | `/api/v1/empleados/liquidaciones/{id}`   | Empleado / Admin | -                                                                                     | Comprobante de liquidación de sueldo/comisiones del barbero con detalle descargable en PDF.                                                     |

---

### MÓDULO 12: Fidelidad Global del SuperAdmin y Cupones (15 Cortes Gratis)
*Control de promociones de lealtad automáticas del SuperAdmin y del negocio.*

| Método | Ruta                                            | Rol Mínimo         | Payload Clave / Query Params                                                                | Respuesta / Efecto en Base de Datos                                                                                                         |
| ------ | ----------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/v1/fidelidad/reglas`                      | Autenticado        | -                                                                                           | Lista las reglas de fidelidad vigentes (`reglas_fidelidad`), incluyendo la regla global de 15 cortes.                                       |
| `POST` | `/api/v1/fidelidad/reglas`                      | Dueño / SuperAdmin | `nombre, servicios_requeridos, porcentaje_descuento, dias_vigencia, aplica_cualquier_estab` | Crea regla de fidelidad propia de la barbería o global (si es SuperAdmin).                                                                  |
| `PUT`  | `/api/v1/fidelidad/reglas/{id}`                 | Dueño / SuperAdmin | `nombre, esta_activo, porcentaje_descuento`                                                 | Modifica parámetros de la regla de fidelidad.                                                                                               |
| `GET`  | `/api/v1/clientes/me/cupones`                   | Cliente            | `estado`                                                                                    | Lista de cupones obtenidos por el cliente (`cupones`), mostrando código, descuento y fecha de vencimiento.                                  |
| `POST` | `/api/v1/cupones/validar`                       | Cajero             | `codigo_cupon, establecimiento_id`                                                          | Valida si un cupón existe, si está vigente y si aplica a la sucursal actual antes de cobrar.                                                |
| `GET`  | `/api/v1/cupones/reembolsos-pendientes`         | SuperAdmin         | `negocio_id`                                                                                | Lista de cupones globales canjeados (`canjes_cupon`) donde `requiere_reembolso_saas = true` para que la plataforma liquide a las barberías. |
| `POST` | `/api/v1/cupones/reembolsos/{id}/marcar-pagado` | SuperAdmin         | -                                                                                           | Marca `reembolsado_saas = true` una vez pagado el reintegro al negocio.                                                                     |

---

### MÓDULO 13: Feed Social Tipo TikTok, Comentarios y Calificaciones
*Red social vertical dentro de la app para viralizar cortes, interactuar con clientes y calificar atenciones.*

| Método   | Ruta                                              | Rol Mínimo       | Payload Clave / Query Params                                                                       | Respuesta / Efecto en Base de Datos                                                                                                                                                                     |
| -------- | ------------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/v1/social/feed`                             | Público          | `cursor, limite`                                                                                   | Feed vertical optimizado con paginación cursor. Retorna videos HLS (`.m3u8`), autor, likes y comentarios.                                                                                               |
| `POST`   | `/api/v1/social/publicaciones/subir-url`          | Empleado / Admin | `tipo_archivo, extension`                                                                          | Genera una Presigned URL segura de Object Storage (S3/Cloudflare R2) para que el celular suba el video directamente sin pasar por el servidor backend.                                                  |
| `POST`   | `/api/v1/social/publicaciones`                    | Empleado / Admin | `establecimiento_id, tipo_media, url_media, url_miniatura, duracion_seg, descripcion, etiquetas[]` | Publica el reel en `publicaciones` una vez procesado el video.                                                                                                                                          |
| `DELETE` | `/api/v1/social/publicaciones/{id}`               | Empleado / Admin | -                                                                                                  | Soft-delete de la publicación (`eliminado_en = now()`).                                                                                                                                                 |
| `POST`   | `/api/v1/social/publicaciones/{id}/reacciones`    | Autenticado      | -                                                                                                  | Da like o quita like a un video (`reacciones_publicacion`). Un trigger actualiza `conteo_likes` en tiempo real.                                                                                         |
| `GET`    | `/api/v1/social/publicaciones/{id}/comentarios`   | Público          | `cursor, limite`                                                                                   | Lista comentarios principales y respuestas anidadas (`comentarios_publicacion`).                                                                                                                        |
| `POST`   | `/api/v1/social/publicaciones/{id}/comentarios`   | Autenticado      | `contenido, comentario_padre_id (opc)`                                                             | Agrega un comentario o responde a uno existente. Un trigger actualiza `conteo_comentarios`.                                                                                                             |
| `DELETE` | `/api/v1/social/comentarios/{id}`                 | Autor / Admin    | -                                                                                                  | Elimina un comentario.                                                                                                                                                                                  |
| `POST`   | `/api/v1/social/establecimientos/{id}/seguir`     | Cliente          | `empleado_id (opc)`                                                                                | Sigue o deja de seguir a una barbería o barbero específico en `seguidores_establecimiento`.                                                                                                             |
| `GET`    | `/api/v1/social/establecimientos/{id}/seguidores` | Público          | `cursor, limite`                                                                                   | Lista de seguidores de la barbería.                                                                                                                                                                     |
| `POST`   | `/api/v1/calificaciones`                          | Cliente          | `ticket_id, puntuacion, comentario`                                                                | Califica un servicio (1 a 5 estrellas). El trigger valida que el ticket esté en `COMPLETADO`, que el autor sea el cliente real y **recalcula automáticamente el promedio de estrellas de la barbería**. |

---

### MÓDULO 14: Notificaciones Multicanal (Push, In-App, SMS, Correo)
*Buzón de notificaciones y seguimiento de envíos de alertas a clientes y barberos.*

| Método | Ruta                                         | Rol Mínimo  | Payload Clave / Query Params    | Respuesta / Efecto en Base de Datos                                                       |
| ------ | -------------------------------------------- | ----------- | ------------------------------- | ----------------------------------------------------------------------------------------- |
| `GET`  | `/api/v1/notificaciones`                     | Autenticado | `solo_no_leidas (bool), limite` | Bandeja de notificaciones del usuario (`notificaciones`) ordenadas por fecha descendente. |
| `PUT`  | `/api/v1/notificaciones/{id}/leer`           | Autenticado | -                               | Marca `leido_en = now()`.                                                                 |
| `PUT`  | `/api/v1/notificaciones/marcar-todas-leidas` | Autenticado | -                               | Marca todas las notificaciones pendientes como leídas.                                    |
| `POST` | `/api/v1/notificaciones/difusion-negocio`    | Admin       | `titulo, cuerpo, canal`         | Envía notificación masiva de promociones a todos los seguidores del establecimiento.      |

---

### MÓDULO 15: Suscripciones SaaS y Monetización de la Plataforma
*Gestión de planes Básico, Pro y Empresarial, cobro de membresías SaaS y control de cuotas.*

| Método | Ruta                           | Rol Mínimo       | Payload Clave / Query Params                    | Respuesta / Efecto en Base de Datos                                                                          |
| ------ | ------------------------------ | ---------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `GET`  | `/api/v1/saas/planes`          | Público          | -                                               | Catálogo de planes de suscripción (`planes_suscripcion`), precios mensuales/anuales y límites.               |
| `GET`  | `/api/v1/saas/mi-suscripcion`  | Dueño            | -                                               | Estado de la suscripción del negocio, ciclo de facturación, cuotas usadas vs contratadas y vencimiento.      |
| `POST` | `/api/v1/saas/suscribir`       | Dueño            | `plan_id, ciclo_facturacion, metodo_pago_token` | Contrata o renueva suscripción SaaS. Genera registro en `pagos_saas`.                                        |
| `POST` | `/api/v1/saas/cancelar`        | Dueño            | -                                               | Marca `cancelar_al_final_periodo = true`.                                                                    |
| `GET`  | `/api/v1/saas/historial-pagos` | Dueño            | -                                               | Historial de facturas y cobros mensuales cobrados a la barbería por el uso del software.                     |
| `POST` | `/api/v1/saas/webhook-pago`    | Pasarela de Pago | Payload firmado                                 | Webhook de confirmación de pago de la pasarela bancaria / QR. Actualiza `pagos_saas` y extiende la vigencia. |

---

### MÓDULO 16: Reportes Gerenciales y Analítica Operativa
*Consultas analíticas consolidadas para el panel de control del dueño de la barbería.*

| Método | Ruta                                      | Rol Mínimo    | Payload Clave / Query Params                                                        | Respuesta / Efecto en Base de Datos                                                                                      |
| ------ | ----------------------------------------- | ------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `GET`  | `/api/v1/reportes/dashboard`              | Dueño / Admin | `establecimiento_id (opc), fecha`                                                   | KPIs en vivo: ingresos del día, tickets atendidos, tiempo promedio en sillón y ausencias.                                |
| `GET`  | `/api/v1/reportes/ventas-periodo`         | Dueño / Admin | `establecimiento_id, fecha_desde, fecha_hasta, agrupacion ('DIA', 'SEMANA', 'MES')` | Gráfico de evolución de ingresos, ticket promedio y desglose servicios vs productos.                                     |
| `GET`  | `/api/v1/reportes/rendimiento-barberos`   | Dueño / Admin | `establecimiento_id, fecha_desde, fecha_hasta`                                      | Tabla comparativa por barbero: clientes atendidos, minutos promedio de corte, recaudación total y comisiones acumuladas. |
| `GET`  | `/api/v1/reportes/duracion-servicios`     | Dueño / Admin | `servicio_id`                                                                       | Lectura de `estadisticas_duracion_servicio`: promedio real de minutos por servicio según histórico.                      |
| `GET`  | `/api/v1/reportes/horas-pico`             | Dueño / Admin | `establecimiento_id, mes`                                                           | Mapa de calor (Heatmap) de afluencia por hora del día y día de la semana.                                                |
| `GET`  | `/api/v1/reportes/rentabilidad-servicios` | Dueño / Admin | `establecimiento_id, fecha_desde, fecha_hasta`                                      | Ranking Pareto (80/20) de servicios más demandados y rentables.                                                          |

---

### MÓDULO 17: Gestión de Miembros, Roles y Control de Acceso (RBAC)
*Administración de miembros del negocio, asignación de roles y permisos granulares por tenant.*

| Método   | Ruta                             | Rol Mínimo | Payload Clave / Query Params                     | Respuesta / Efecto en Base de Datos                                               |
| -------- | -------------------------------- | ---------- | ------------------------------------------------ | --------------------------------------------------------------------------------- |
| `GET`    | `/api/v1/roles`                  | Admin      | -                                                | Lista de roles disponibles en la plataforma (`roles`).                            |
| `POST`   | `/api/v1/roles`                  | SuperAdmin | `nombre, clave, descripcion`                     | Creación de roles de sistema.                                                     |
| `PUT`    | `/api/v1/roles/{id}`             | SuperAdmin | `nombre, descripcion`                            | Modificación de roles.                                                            |
| `GET`    | `/api/v1/permisos`               | Admin      | -                                                | Catálogo maestro de permisos granulares (`permisos`).                             |
| `GET`    | `/api/v1/roles/{id}/permisos`    | Admin      | -                                                | Lista de permisos asignados a un rol (`rol_permisos`).                            |
| `POST`   | `/api/v1/roles/{id}/permisos`    | SuperAdmin | `permisos_ids[]`                                 | Asignación o actualización de permisos de un rol en `rol_permisos`.               |
| `GET`    | `/api/v1/negocios/miembros`      | Admin      | `establecimiento_id (opc)`                       | Lista de empleados y encargados con membresía en el negocio (`miembros_negocio`). |
| `POST`   | `/api/v1/negocios/miembros`      | Admin      | `usuario_id, rol_id, establecimiento_defecto_id` | Vincula a un usuario con un rol dentro del tenant en `miembros_negocio`.          |
| `PUT`    | `/api/v1/negocios/miembros/{id}` | Admin      | `rol_id, esta_activo`                            | Cambia el rol o suspende la membresía de un empleado en la barbería.              |
| `DELETE` | `/api/v1/negocios/miembros/{id}` | Admin      | -                                                | Remueve al usuario del negocio.                                                   |

---

### MÓDULO 18: Gateway en Tiempo Real (WebSockets / SSE) y Sincronización Outbox
*Canales de comunicación bidireccional y consumo del Transactional Outbox Pattern.*

| Canal / Protocolo             | Evento Emitido                        | Payload                                                        | Descripción de Funcionamiento                                                                               |
| ----------------------------- | ------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `WS /v1/ws`                   | `subscribir:cola`                     | `{ establecimiento_id, empleado_id }`                          | El cliente móvil se suscribe a las actualizaciones en vivo de la cola de su barbero.                        |
| `WS /v1/ws`                   | `cola:actualizada`                    | `{ ticket_id, posicion, estado, inicio_estimado_en }`          | Emitido por el worker que consume `eventos_outbox` y publica en Redis Pub/Sub al cambiar turnos.            |
| `WS /v1/ws`                   | `ticket:llamado`                      | `{ ticket_id, codigo_ticket, nombre_cliente, barbero_nombre }` | Alerta urgente que hace vibrar la app móvil y actualiza la pantalla gigante de la barbería.                 |
| `SSE /v1/sse/pantalla-turnos` | `turnos:sync`                         | `{ en_atencion: [...], siguientes_llamados: [...] }`           | Server-Sent Events de sólo lectura optimizado para monitores TV de sala de espera sin autenticación pesada. |
| `GET`                         | `/api/v1/infra/outbox/pendientes`     | Worker / Daemon                                                | `limite`                                                                                                    | Endpoint de respaldo para polleo de eventos no procesados en `eventos_outbox`. |
| `POST`                        | `/api/v1/infra/outbox/{id}/procesado` | Worker / Daemon                                                | -                                                                                                           | Marca `procesado = true` en `eventos_outbox`.                                  |

---

### MÓDULO 19: Administración Global (SuperAdmin) y Auditoría Forense
*Monitoreo global de la plataforma a nivel nacional, configuración de cuotas extraordinarias y auditoría.*

| Método | Ruta                                            | Rol Mínimo         | Payload Clave / Query Params                                                                                             | Respuesta / Efecto en Base de Datos                                                                                             |
| ------ | ----------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/v1/superadmin/metricas-nacionales`        | SuperAdmin         | -                                                                                                                        | Dashboard general: total de barberías activas, usuarios registrados, tickets atendidos hoy y volumen transaccionado en Bolivia. |
| `GET`  | `/api/v1/superadmin/negocios`                   | SuperAdmin         | `estado, plan_id, q, limite`                                                                                             | Lista de todos los tenants registrados con semáforo de uso de cuotas.                                                           |
| `PUT`  | `/api/v1/superadmin/negocios/{id}/extra-cuotas` | SuperAdmin         | `extra_establecimientos, extra_empleados, extra_productos`                                                               | Asigna cuotas personalizadas a un negocio en `suscripciones_negocio`.                                                           |
| `PUT`  | `/api/v1/superadmin/negocios/{id}/estado`       | SuperAdmin         | `estado ('ACTIVO', 'SUSPENDIDO')`                                                                                        | Suspende el acceso a una barbería por falta de pago o infracción.                                                               |
| `POST` | `/api/v1/superadmin/saas/planes`                | SuperAdmin         | `codigo, nombre, descripcion, precio_mensual, precio_anual, limite_establecimientos, limite_empleados, limite_productos` | Crea un nuevo plan en `planes_suscripcion`.                                                                                     |
| `PUT`  | `/api/v1/superadmin/saas/planes/{id}`           | SuperAdmin         | `nombre, precio_mensual, precio_anual, limites`                                                                          | Actualiza características o precios de un plan SaaS.                                                                            |
| `POST` | `/api/v1/superadmin/geo/paises`                 | SuperAdmin         | `codigo_iso, nombre`                                                                                                     | Registra un nuevo país en `paises`.                                                                                             |
| `POST` | `/api/v1/superadmin/geo/departamentos`          | SuperAdmin         | `pais_id, nombre, codigo`                                                                                                | Registra departamento en `departamentos`.                                                                                       |
| `POST` | `/api/v1/superadmin/geo/ciudades`               | SuperAdmin         | `departamento_id, nombre`                                                                                                | Registra ciudad en `ciudades`.                                                                                                  |
| `GET`  | `/api/v1/auditoria/logs`                        | SuperAdmin / Admin | `tabla_afectada, usuario_id, fecha_desde, limite`                                                                        | Consulta forense del historial inmutable de cambios en `auditoria_logs` con diff de datos anteriores vs nuevos (`JSONB`).       |

---

## 4. Matriz de Códigos de Error Específicos del Dominio

Para que el frontend móvil no dependa de comparar cadenas de texto, el backend emite códigos de error estructurados:

| Código de Error                   |     HTTP Status     | Causa en el Negocio                                                                                   |
| --------------------------------- | :-----------------: | ----------------------------------------------------------------------------------------------------- |
| `BARBERO_NO_DISPONIBLE`           |   `409 Conflict`    | El barbero seleccionado tiene `disponible_para_cola = false` o está en descanso/ausencia.             |
| `SOLAPAMIENTO_CITA_EXISTENTE`     |   `409 Conflict`    | Disparado por el constraint `EXCLUDE USING gist` de PostgreSQL al intentar reservar una hora ocupada. |
| `LIMITE_CUOTA_ESTABLECIMIENTOS`   |   `403 Forbidden`   | El negocio intentó crear más sucursales de las permitidas por su plan (`trg_validar_cuota_plan`).     |
| `LIMITE_CUOTA_EMPLEADOS`          |   `403 Forbidden`   | Superó el límite de profesionales de su plan actual.                                                  |
| `LIMITE_CUOTA_PRODUCTOS`          |   `403 Forbidden`   | Superó el límite de productos en catálogo.                                                            |
| `STOCK_INSUFICIENTE`              | `422 Unprocessable` | Se intentó vender una cantidad mayor al `stock_actual` disponible en la sucursal.                     |
| `CUPON_NO_DISPONIBLE_O_EXPIRADO`  |  `400 Bad Request`  | El cupón de 15 cortes ya fue canjeado o superó su fecha límite de vigencia.                           |
| `PETICION_DUPLICADA_IDEMPOTENCIA` |     `200 / 409`     | Se detectó el mismo `Idempotency-Key` en proceso o ya resuelto.                                       |
| `TURNO_CAJA_NO_ABIERTO`           | `412 Precondition`  | Se intentó cobrar una venta en un local que no tiene un turno de caja abierto para el cajero.         |
