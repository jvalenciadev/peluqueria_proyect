-- ============================================================================
-- PLATAFORMA SaaS MULTI-TENANT PARA PELUQUERÍAS, BARBERÍAS Y COMERCIO
-- Script PostgreSQL Completo v2 en Español (PostgreSQL 16 + PostGIS)
-- ============================================================================

BEGIN;

-- 1. EXTENSIONES
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 2. TIPOS ENUM
CREATE TYPE estado_negocio AS ENUM ('ACTIVO', 'SUSPENDIDO', 'PENDIENTE_VERIFICACION', 'INACTIVO');
CREATE TYPE estado_laboral AS ENUM ('ACTIVO', 'CON_LICENCIA', 'SUSPENDIDO', 'CESADO');
CREATE TYPE tipo_ausencia AS ENUM ('VACACIONES', 'PERMISO', 'DESCANSO_MEDICO', 'PERSONAL', 'OTRO');
CREATE TYPE estado_cita AS ENUM ('PENDIENTE', 'CONFIRMADA', 'EN_RECEPCION', 'COMPLETADA', 'CANCELADA', 'NO_ASISTIO');
CREATE TYPE origen_ticket AS ENUM ('APP', 'WEB', 'PRESENCIAL', 'CITA');
CREATE TYPE modo_asignacion AS ENUM ('MANUAL', 'AUTOMATICO');
CREATE TYPE estado_ticket AS ENUM ('ESPERANDO', 'LLAMADO', 'EN_ATENCION', 'PAUSADO', 'COMPLETADO', 'CANCELADO', 'NO_ASISTIO', 'TRANSFERIDO');
CREATE TYPE estado_moderacion AS ENUM ('PENDIENTE', 'APROBADO', 'RECHAZADO', 'REPORTADO');
CREATE TYPE evento_notificacion AS ENUM (
    'TICKET_CREADO', 'TURNO_PROXIMO', 'TURNO_LLAMADO', 'CAMBIO_POSICION',
    'ALERTA_RETRASO', 'TICKET_CANCELADO', 'ATENCION_INICIADA', 'ATENCION_FINALIZADA',
    'CUPON_OTORGADO', 'NUEVA_PUBLICACION', 'NUEVO_COMENTARIO', 'COMPRA_CONFIRMADA'
);
CREATE TYPE canal_notificacion AS ENUM ('PUSH', 'CORREO', 'SMS', 'EN_APP');
CREATE TYPE estado_notificacion AS ENUM ('PENDIENTE', 'ENVIADO', 'FALLIDO', 'LEIDO');
CREATE TYPE estado_suscripcion AS ENUM ('PRUEBA', 'ACTIVA', 'MORA', 'CANCELADA', 'EXPIRADA');
CREATE TYPE ciclo_facturacion AS ENUM ('MENSUAL', 'ANUAL');
CREATE TYPE estado_pago AS ENUM ('PENDIENTE', 'EXITOSO', 'FALLIDO', 'REEMBOLSADO');
CREATE TYPE tipo_pago_cliente AS ENUM (
    'EFECTIVO', 'QR_SIMPLE', 'TIGO_MONEY', 'TARJETA_DEBITO', 'TARJETA_CREDITO',
    'TRANSFERENCIA_BANCARIA', 'BILLETERA_DIGITAL', 'CUPON'
);
CREATE TYPE plataforma_dispositivo AS ENUM ('ANDROID', 'IOS', 'WEB');
CREATE TYPE categoria_gasto AS ENUM (
    'INSUMOS', 'ALQUILER', 'SERVICIOS_BASICOS', 'ADELANTO_EMPLEADO', 'MANTENIMIENTO',
    'PUBLICIDAD', 'RETIRO_DUENO', 'OTRO'
);
CREATE TYPE tipo_item_venta AS ENUM ('SERVICIO', 'PRODUCTO');
CREATE TYPE tipo_movimiento_inventario AS ENUM ('ENTRADA', 'SALIDA_VENTA', 'AJUSTE_POSITIVO', 'AJUSTE_NEGATIVO', 'DEVOLUCION');
CREATE TYPE financiador_cupon AS ENUM ('PLATAFORMA_SAAS', 'NEGOCIO');
CREATE TYPE estado_cupon AS ENUM ('DISPONIBLE', 'CANJEADO', 'EXPIRADO', 'ANULADO');
CREATE TYPE tipo_media_publicacion AS ENUM ('VIDEO', 'IMAGEN');
CREATE TYPE estado_outbox AS ENUM ('PENDIENTE', 'PROCESADO', 'FALLIDO');

-- 3. FUNCIONES AUXILIARES DE CONTEXTO Y AUDITORÍA
CREATE OR REPLACE FUNCTION app_negocio_actual_id() RETURNS UUID AS $$
    SELECT NULLIF(current_setting('app.negocio_actual_id', true), '')::UUID;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION app_usuario_actual_id() RETURNS UUID AS $$
    SELECT NULLIF(current_setting('app.usuario_actual_id', true), '')::UUID;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION app_es_admin_global() RETURNS BOOLEAN AS $$
    SELECT COALESCE(NULLIF(current_setting('app.es_admin_global', true), '')::BOOLEAN, false);
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION trg_actualizar_fecha_modificacion() RETURNS TRIGGER AS $$
BEGIN
    NEW.actualizado_en = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 4. MÓDULO GEOGRÁFICO GLOBAL
-- ============================================================================
CREATE TABLE paises (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo_iso      CHAR(2) NOT NULL UNIQUE,
    nombre          VARCHAR(100) NOT NULL,
    codigo_telefono VARCHAR(10) NOT NULL,
    moneda_defecto  CHAR(3) NOT NULL,
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE departamentos (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pais_id        UUID NOT NULL REFERENCES paises(id) ON DELETE RESTRICT,
    nombre         VARCHAR(100) NOT NULL,
    codigo         VARCHAR(20),
    creado_en      TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (pais_id, nombre)
);

CREATE TABLE ciudades (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    departamento_id UUID NOT NULL REFERENCES departamentos(id) ON DELETE RESTRICT,
    nombre          VARCHAR(120) NOT NULL,
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (departamento_id, nombre)
);

-- ============================================================================
-- 5. MÓDULO IDENTIDAD Y USUARIOS
-- ============================================================================
CREATE TABLE usuarios (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    correo           VARCHAR(255) NOT NULL,
    clave_hash       TEXT,
    nombre_completo  VARCHAR(150) NOT NULL,
    telefono         VARCHAR(30),
    url_avatar       TEXT,
    google_id        VARCHAR(128) UNIQUE,
    facebook_id      VARCHAR(128) UNIQUE,
    apple_id         VARCHAR(128) UNIQUE,
    es_admin_global  BOOLEAN NOT NULL DEFAULT false,
    esta_activo      BOOLEAN NOT NULL DEFAULT true,
    ultimo_acceso_en TIMESTAMPTZ,
    creado_en        TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en   TIMESTAMPTZ NOT NULL DEFAULT now(),
    eliminado_en     TIMESTAMPTZ
);

CREATE UNIQUE INDEX uq_usuarios_correo_activo ON usuarios (LOWER(correo)) WHERE eliminado_en IS NULL;

-- ============================================================================
-- 6. MÓDULO NEGOCIOS Y ESTABLECIMIENTOS (TENANTS)
-- ============================================================================
CREATE TABLE negocios (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre                 VARCHAR(150) NOT NULL,
    razon_social           VARCHAR(200),
    ruc_nit                VARCHAR(50),
    slug                   VARCHAR(120) NOT NULL UNIQUE,
    descripcion            TEXT,
    url_logo               TEXT,
    correo                 VARCHAR(255) NOT NULL,
    telefono               VARCHAR(30) NOT NULL,
    estado                 estado_negocio NOT NULL DEFAULT 'ACTIVO',
    configuracion_regional VARCHAR(10) NOT NULL DEFAULT 'es-BO',
    moneda_defecto         CHAR(3) NOT NULL DEFAULT 'BOB',
    fecha_registro         TIMESTAMPTZ NOT NULL DEFAULT now(),
    creado_en              TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en         TIMESTAMPTZ NOT NULL DEFAULT now(),
    eliminado_en           TIMESTAMPTZ
);

CREATE INDEX idx_negocios_estado ON negocios (estado) WHERE eliminado_en IS NULL;

CREATE TABLE establecimientos (
    id                           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id                   UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    nombre                       VARCHAR(150) NOT NULL,
    slug                         VARCHAR(120) NOT NULL,
    descripcion                  TEXT,
    direccion                    VARCHAR(255) NOT NULL,
    ciudad_id                    UUID NOT NULL REFERENCES ciudades(id) ON DELETE RESTRICT,
    codigo_postal                VARCHAR(20),
    ubicacion                    GEOGRAPHY(Point, 4326) NOT NULL,
    latitud                      NUMERIC(9,6) NOT NULL CHECK (latitud BETWEEN -90 AND 90),
    longitud                     NUMERIC(9,6) NOT NULL CHECK (longitud BETWEEN -180 AND 180),
    zona_horaria                 VARCHAR(64) NOT NULL DEFAULT 'America/La_Paz',
    telefono                     VARCHAR(30) NOT NULL,
    correo                       VARCHAR(255),
    esta_activo                  BOOLEAN NOT NULL DEFAULT true,
    permite_multiples_servicios  BOOLEAN NOT NULL DEFAULT true,
    asignacion_automatica_activa BOOLEAN NOT NULL DEFAULT true,
    ventana_cancelacion_min      INT NOT NULL DEFAULT 15 CHECK (ventana_cancelacion_min >= 0),
    calificacion_promedio        NUMERIC(3,2) NOT NULL DEFAULT 0.00 CHECK (calificacion_promedio BETWEEN 0 AND 5),
    cantidad_resenas             INT NOT NULL DEFAULT 0 CHECK (cantidad_resenas >= 0),
    creado_en                    TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en               TIMESTAMPTZ NOT NULL DEFAULT now(),
    eliminado_en                 TIMESTAMPTZ,
    UNIQUE (negocio_id, slug)
);

CREATE INDEX idx_establecimientos_ubicacion_gist ON establecimientos USING GIST (ubicacion) WHERE eliminado_en IS NULL AND esta_activo = true;
CREATE INDEX idx_establecimientos_ciudad_rating ON establecimientos (ciudad_id, calificacion_promedio DESC) WHERE eliminado_en IS NULL AND esta_activo = true;

CREATE OR REPLACE FUNCTION trg_sincronizar_ubicacion_establecimiento() RETURNS TRIGGER AS $$
BEGIN
    NEW.ubicacion = ST_SetSRID(ST_MakePoint(NEW.longitud::double precision, NEW.latitud::double precision), 4326)::geography;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER sincronizar_ubicacion_establecimiento_biu
BEFORE INSERT OR UPDATE OF latitud, longitud ON establecimientos
FOR EACH ROW EXECUTE FUNCTION trg_sincronizar_ubicacion_establecimiento();

CREATE TABLE fotos_establecimiento (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id         UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    establecimiento_id UUID NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    url                TEXT NOT NULL,
    descripcion        VARCHAR(200),
    es_portada         BOOLEAN NOT NULL DEFAULT false,
    orden              INT NOT NULL DEFAULT 0,
    creado_en          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 7. ROLES, PERMISOS Y MEMBRESÍAS DE NEGOCIO
-- ============================================================================
CREATE TABLE roles (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id     UUID REFERENCES negocios(id) ON DELETE CASCADE,
    codigo         VARCHAR(50) NOT NULL,
    nombre         VARCHAR(100) NOT NULL,
    descripcion    TEXT,
    es_sistema     BOOLEAN NOT NULL DEFAULT false,
    creado_en      TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_roles_alcance_codigo
ON roles (COALESCE(negocio_id, '00000000-0000-0000-0000-000000000000'::UUID), codigo);

CREATE TABLE permisos (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo      VARCHAR(100) NOT NULL UNIQUE,
    modulo      VARCHAR(50) NOT NULL,
    descripcion TEXT
);

CREATE TABLE rol_permisos (
    rol_id     UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permiso_id UUID NOT NULL REFERENCES permisos(id) ON DELETE CASCADE,
    PRIMARY KEY (rol_id, permiso_id)
);

CREATE TABLE miembros_negocio (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id         UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    usuario_id         UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    rol_id             UUID NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    establecimiento_id UUID REFERENCES establecimientos(id) ON DELETE CASCADE,
    esta_activo        BOOLEAN NOT NULL DEFAULT true,
    creado_en          TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_miembro_negocio_alcance
ON miembros_negocio (negocio_id, usuario_id, COALESCE(establecimiento_id, '00000000-0000-0000-0000-000000000000'::UUID));

-- ============================================================================
-- 8. MÓDULO SUSCRIPCIONES SaaS Y LÍMITES DEL SUPERADMIN
-- ============================================================================
CREATE TABLE planes_suscripcion (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo                VARCHAR(50) NOT NULL UNIQUE,
    nombre                VARCHAR(100) NOT NULL,
    descripcion           TEXT,
    precio_mensual        NUMERIC(12,2) NOT NULL CHECK (precio_mensual >= 0),
    precio_anual          NUMERIC(12,2) NOT NULL CHECK (precio_anual >= 0),
    moneda                CHAR(3) NOT NULL DEFAULT 'USD',
    max_establecimientos  INT NOT NULL CHECK (max_establecimientos > 0),
    max_empleados         INT NOT NULL CHECK (max_empleados > 0),
    max_productos         INT NOT NULL DEFAULT 50 CHECK (max_productos >= 0),
    max_publicaciones_mes INT NOT NULL DEFAULT 30 CHECK (max_publicaciones_mes >= 0),
    max_almacenamiento_mb INT NOT NULL DEFAULT 1024 CHECK (max_almacenamiento_mb > 0),
    funcionalidades       JSONB NOT NULL DEFAULT '{}'::jsonb,
    esta_activo           BOOLEAN NOT NULL DEFAULT true,
    creado_en             TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE suscripciones_negocio (
    id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id                UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    plan_id                   UUID NOT NULL REFERENCES planes_suscripcion(id) ON DELETE RESTRICT,
    estado                    estado_suscripcion NOT NULL,
    ciclo_facturacion         ciclo_facturacion NOT NULL,
    inicio_periodo_actual     TIMESTAMPTZ NOT NULL,
    fin_periodo_actual        TIMESTAMPTZ NOT NULL,
    cancelar_al_final_periodo BOOLEAN NOT NULL DEFAULT false,
    fin_prueba_en             TIMESTAMPTZ,
    extra_establecimientos     INT NOT NULL DEFAULT 0 CHECK (extra_establecimientos >= 0),
    extra_empleados           INT NOT NULL DEFAULT 0 CHECK (extra_empleados >= 0),
    extra_productos           INT NOT NULL DEFAULT 0 CHECK (extra_productos >= 0),
    creado_en                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en            TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (inicio_periodo_actual < fin_periodo_actual)
);

CREATE UNIQUE INDEX uq_negocio_suscripcion_activa
ON suscripciones_negocio (negocio_id)
WHERE estado IN ('PRUEBA', 'ACTIVA', 'MORA');

CREATE TABLE pagos_saas (
    id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id               UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    suscripcion_id           UUID NOT NULL REFERENCES suscripciones_negocio(id) ON DELETE RESTRICT,
    monto                    NUMERIC(12,2) NOT NULL CHECK (monto >= 0),
    moneda                   CHAR(3) NOT NULL,
    estado_pago              estado_pago NOT NULL,
    pasarela                 VARCHAR(50) NOT NULL,
    id_transaccion_pasarela  VARCHAR(150) NOT NULL UNIQUE,
    inicio_periodo_facturado TIMESTAMPTZ NOT NULL,
    fin_periodo_facturado    TIMESTAMPTZ NOT NULL,
    pagado_en                TIMESTAMPTZ,
    metadatos                JSONB,
    creado_en                TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 9. MÓDULO EMPLEADOS Y SERVICIOS
-- ============================================================================
CREATE TABLE empleados (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id           UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    usuario_id           UUID REFERENCES usuarios(id) ON DELETE SET NULL,
    nombres              VARCHAR(100) NOT NULL,
    apellidos            VARCHAR(100) NOT NULL,
    nombre_publico       VARCHAR(120) NOT NULL,
    url_foto             TEXT,
    especialidad         VARCHAR(150),
    biografia            TEXT,
    estado_laboral       estado_laboral NOT NULL DEFAULT 'ACTIVO',
    fecha_contratacion   DATE,
    disponible_para_cola BOOLEAN NOT NULL DEFAULT true,
    creado_en            TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en       TIMESTAMPTZ NOT NULL DEFAULT now(),
    eliminado_en         TIMESTAMPTZ
);

CREATE INDEX idx_empleados_negocio_activo ON empleados (negocio_id, estado_laboral) WHERE eliminado_en IS NULL;

CREATE TABLE empleado_establecimientos (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id         UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    empleado_id        UUID NOT NULL REFERENCES empleados(id) ON DELETE CASCADE,
    establecimiento_id UUID NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    esta_activo        BOOLEAN NOT NULL DEFAULT true,
    asignado_en        TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (empleado_id, establecimiento_id)
);

CREATE TABLE categorias_servicio (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id     UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    nombre         VARCHAR(100) NOT NULL,
    descripcion    TEXT,
    orden          INT NOT NULL DEFAULT 0,
    esta_activo    BOOLEAN NOT NULL DEFAULT true,
    creado_en      TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
    eliminado_en   TIMESTAMPTZ
);

CREATE TABLE servicios (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id        UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    categoria_id      UUID NOT NULL REFERENCES categorias_servicio(id) ON DELETE RESTRICT,
    nombre            VARCHAR(120) NOT NULL,
    descripcion       TEXT,
    precio_base       NUMERIC(12,2) NOT NULL CHECK (precio_base >= 0),
    duracion_base_min INT NOT NULL CHECK (duracion_base_min > 0),
    url_imagen        TEXT,
    esta_activo       BOOLEAN NOT NULL DEFAULT true,
    creado_en         TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en    TIMESTAMPTZ NOT NULL DEFAULT now(),
    eliminado_en      TIMESTAMPTZ
);

CREATE TABLE servicios_establecimiento (
    id                         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id                 UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    establecimiento_id         UUID NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    servicio_id                UUID NOT NULL REFERENCES servicios(id) ON DELETE CASCADE,
    precio_personalizado       NUMERIC(12,2) CHECK (precio_personalizado >= 0),
    duracion_personalizada_min INT CHECK (duracion_personalizada_min > 0),
    esta_activo                BOOLEAN NOT NULL DEFAULT true,
    creado_en                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en             TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (establecimiento_id, servicio_id)
);

CREATE TABLE servicios_empleado (
    id                         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id                 UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    empleado_id                UUID NOT NULL REFERENCES empleados(id) ON DELETE CASCADE,
    servicio_id                UUID NOT NULL REFERENCES servicios(id) ON DELETE CASCADE,
    precio_personalizado       NUMERIC(12,2) CHECK (precio_personalizado >= 0),
    duracion_personalizada_min INT CHECK (duracion_personalizada_min > 0),
    esta_activo                BOOLEAN NOT NULL DEFAULT true,
    creado_en                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en             TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (empleado_id, servicio_id)
);

-- ============================================================================
-- 10. MÓDULO HORARIOS Y DISPONIBILIDAD
-- ============================================================================
CREATE TABLE horarios_empleado (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id         UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    empleado_id        UUID NOT NULL REFERENCES empleados(id) ON DELETE CASCADE,
    establecimiento_id UUID NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    dia_semana         SMALLINT NOT NULL CHECK (dia_semana BETWEEN 0 AND 6),
    hora_inicio        TIME NOT NULL,
    hora_fin           TIME NOT NULL,
    es_descanso        BOOLEAN NOT NULL DEFAULT false,
    vigente_desde      DATE,
    vigente_hasta      DATE,
    esta_activo        BOOLEAN NOT NULL DEFAULT true,
    creado_en          TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en     TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (hora_inicio < hora_fin),
    CHECK (vigente_desde IS NULL OR vigente_hasta IS NULL OR vigente_desde <= vigente_hasta)
);

CREATE INDEX idx_horarios_empleado_consulta
ON horarios_empleado (empleado_id, establecimiento_id, dia_semana, esta_activo);

CREATE TABLE ausencias_empleado (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id         UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    empleado_id        UUID NOT NULL REFERENCES empleados(id) ON DELETE CASCADE,
    establecimiento_id UUID REFERENCES establecimientos(id) ON DELETE CASCADE,
    tipo_ausencia      tipo_ausencia NOT NULL,
    inicia_en          TIMESTAMPTZ NOT NULL,
    termina_en         TIMESTAMPTZ NOT NULL,
    notas              TEXT,
    esta_aprobado      BOOLEAN NOT NULL DEFAULT true,
    creado_en          TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en     TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (inicia_en < termina_en)
);

CREATE INDEX idx_ausencias_empleado_rango ON ausencias_empleado (empleado_id, inicia_en, termina_en) WHERE esta_aprobado = true;

CREATE TABLE feriados_establecimiento (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id         UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    establecimiento_id UUID NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    fecha_feriado      DATE NOT NULL,
    nombre             VARCHAR(120) NOT NULL,
    esta_cerrado       BOOLEAN NOT NULL DEFAULT true,
    hora_apertura      TIME,
    hora_cierre        TIME,
    creado_en          TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (establecimiento_id, fecha_feriado),
    CHECK (esta_cerrado = true OR (hora_apertura IS NOT NULL AND hora_cierre IS NOT NULL AND hora_apertura < hora_cierre))
);

-- ============================================================================
-- 11. MÓDULO CLIENTES GLOBALES
-- ============================================================================
CREATE TABLE clientes (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id             UUID NOT NULL UNIQUE REFERENCES usuarios(id) ON DELETE CASCADE,
    idioma_preferido       VARCHAR(10) NOT NULL DEFAULT 'es-BO',
    ciudad_defecto_id      UUID REFERENCES ciudades(id) ON DELETE SET NULL,
    cantidad_inasistencias INT NOT NULL DEFAULT 0 CHECK (cantidad_inasistencias >= 0),
    creado_en              TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE clientes_favoritos (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cliente_id         UUID NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
    establecimiento_id UUID REFERENCES establecimientos(id) ON DELETE CASCADE,
    empleado_id        UUID REFERENCES empleados(id) ON DELETE CASCADE,
    creado_en          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (establecimiento_id IS NOT NULL OR empleado_id IS NOT NULL),
    UNIQUE (cliente_id, establecimiento_id, empleado_id)
);

CREATE INDEX idx_favoritos_cliente ON clientes_favoritos (cliente_id);

-- ============================================================================
-- 12. MÓDULO CITAS PROGRAMADAS Y COLAS EN TIEMPO REAL (CORE)
-- ============================================================================
CREATE TABLE citas_programadas (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id         UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    establecimiento_id UUID NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    empleado_id        UUID NOT NULL REFERENCES empleados(id) ON DELETE RESTRICT,
    cliente_id         UUID REFERENCES clientes(id) ON DELETE SET NULL,
    nombre_invitado    VARCHAR(120),
    telefono_invitado  VARCHAR(30),
    inicio_programado  TIMESTAMPTZ NOT NULL,
    fin_programado     TIMESTAMPTZ NOT NULL,
    estado             estado_cita NOT NULL DEFAULT 'CONFIRMADA',
    notas              TEXT,
    creado_en          TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en     TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (cliente_id IS NOT NULL OR nombre_invitado IS NOT NULL),
    CHECK (inicio_programado < fin_programado)
);

ALTER TABLE citas_programadas
ADD CONSTRAINT ex_citas_sin_solapamiento
EXCLUDE USING gist (
    empleado_id WITH =,
    tstzrange(inicio_programado, fin_programado, '[)') WITH &&
) WHERE (estado IN ('PENDIENTE', 'CONFIRMADA', 'EN_RECEPCION'));

CREATE TABLE tickets_cola (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id                  UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    establecimiento_id          UUID NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    empleado_id                 UUID NOT NULL REFERENCES empleados(id) ON DELETE RESTRICT,
    cliente_id                  UUID REFERENCES clientes(id) ON DELETE SET NULL,
    cita_id                     UUID REFERENCES citas_programadas(id) ON DELETE SET NULL,
    ticket_origen_id            UUID REFERENCES tickets_cola(id) ON DELETE SET NULL,
    numero_ticket               VARCHAR(20) NOT NULL,
    fecha_cola                  DATE NOT NULL,
    origen                      origen_ticket NOT NULL,
    modo_asignacion             modo_asignacion NOT NULL,
    estado                      estado_ticket NOT NULL DEFAULT 'ESPERANDO',
    nivel_prioridad             SMALLINT NOT NULL DEFAULT 0 CHECK (nivel_prioridad >= 0),
    posicion_cola               INT,
    duracion_total_estimada_min INT NOT NULL CHECK (duracion_total_estimada_min > 0),
    precio_total                NUMERIC(12,2) NOT NULL CHECK (precio_total >= 0),
    inicio_estimado_en          TIMESTAMPTZ NOT NULL,
    fin_estimado_en             TIMESTAMPTZ NOT NULL,
    llamado_en                  TIMESTAMPTZ,
    iniciado_en                 TIMESTAMPTZ,
    pausado_en                  TIMESTAMPTZ,
    segundos_pausados           INT NOT NULL DEFAULT 0 CHECK (segundos_pausados >= 0),
    completado_en               TIMESTAMPTZ,
    cancelado_en                TIMESTAMPTZ,
    motivo_cancelacion          TEXT,
    nombre_invitado             VARCHAR(120),
    telefono_invitado           VARCHAR(30),
    creado_en                   TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en              TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (establecimiento_id, fecha_cola, numero_ticket),
    CHECK (cliente_id IS NOT NULL OR nombre_invitado IS NOT NULL)
);

CREATE UNIQUE INDEX uq_posicion_cola_activa
ON tickets_cola (establecimiento_id, empleado_id, posicion_cola)
WHERE estado IN ('ESPERANDO', 'LLAMADO', 'EN_ATENCION', 'PAUSADO') AND posicion_cola IS NOT NULL;

CREATE INDEX idx_cola_activa_consulta
ON tickets_cola (establecimiento_id, empleado_id, estado, posicion_cola)
WHERE estado IN ('ESPERANDO', 'LLAMADO', 'EN_ATENCION', 'PAUSADO');

CREATE INDEX idx_cola_historial_cliente
ON tickets_cola (cliente_id, creado_en DESC)
WHERE cliente_id IS NOT NULL;

CREATE TABLE ticket_servicios (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id            UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    ticket_id             UUID NOT NULL REFERENCES tickets_cola(id) ON DELETE CASCADE,
    servicio_id           UUID NOT NULL REFERENCES servicios(id) ON DELETE RESTRICT,
    orden                 INT NOT NULL DEFAULT 1,
    precio_unitario       NUMERIC(12,2) NOT NULL CHECK (precio_unitario >= 0),
    duracion_estimada_min INT NOT NULL CHECK (duracion_estimada_min > 0),
    duracion_real_min     INT CHECK (duracion_real_min >= 0),
    creado_en             TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE historial_estados_ticket (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id              UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    ticket_id               UUID NOT NULL REFERENCES tickets_cola(id) ON DELETE CASCADE,
    estado_anterior         estado_ticket,
    estado_nuevo            estado_ticket NOT NULL,
    cambiado_por_usuario_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
    motivo                  TEXT,
    cambiado_en             TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_historial_ticket ON historial_estados_ticket (ticket_id, cambiado_en);

CREATE TABLE estadisticas_duracion_servicio (
    id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id               UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    establecimiento_id       UUID NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    empleado_id              UUID NOT NULL REFERENCES empleados(id) ON DELETE CASCADE,
    servicio_id              UUID NOT NULL REFERENCES servicios(id) ON DELETE CASCADE,
    cantidad_muestras        INT NOT NULL DEFAULT 0 CHECK (cantidad_muestras >= 0),
    duracion_promedio_min    NUMERIC(6,2) NOT NULL CHECK (duracion_promedio_min > 0),
    ultima_duracion_real_min INT NOT NULL CHECK (ultima_duracion_real_min > 0),
    actualizado_en           TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (establecimiento_id, empleado_id, servicio_id)
);

-- ============================================================================
-- 13. MÓDULO PRODUCTOS, INVENTARIO, VENTAS (POS), CAJA Y GANANCIAS
-- ============================================================================
CREATE TABLE categorias_producto (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id     UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    nombre         VARCHAR(100) NOT NULL,
    descripcion    TEXT,
    orden          INT NOT NULL DEFAULT 0,
    esta_activo    BOOLEAN NOT NULL DEFAULT true,
    creado_en      TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
    eliminado_en   TIMESTAMPTZ
);

CREATE TABLE productos (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id     UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    categoria_id   UUID NOT NULL REFERENCES categorias_producto(id) ON DELETE RESTRICT,
    sku            VARCHAR(60),
    codigo_barras  VARCHAR(80),
    nombre         VARCHAR(150) NOT NULL,
    descripcion    TEXT,
    precio_costo   NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (precio_costo >= 0),
    precio_venta   NUMERIC(12,2) NOT NULL CHECK (precio_venta >= 0),
    url_imagen     TEXT,
    controla_stock BOOLEAN NOT NULL DEFAULT true,
    esta_activo    BOOLEAN NOT NULL DEFAULT true,
    creado_en      TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
    eliminado_en   TIMESTAMPTZ
);

CREATE UNIQUE INDEX uq_productos_negocio_sku ON productos (negocio_id, sku) WHERE sku IS NOT NULL AND eliminado_en IS NULL;

CREATE TABLE inventario_establecimiento (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id         UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    establecimiento_id UUID NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    producto_id        UUID NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    stock_actual       INT NOT NULL DEFAULT 0 CHECK (stock_actual >= 0),
    stock_minimo       INT NOT NULL DEFAULT 5 CHECK (stock_minimo >= 0),
    actualizado_en     TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (establecimiento_id, producto_id)
);

CREATE TABLE movimientos_inventario (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id         UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    establecimiento_id UUID NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    producto_id        UUID NOT NULL REFERENCES productos(id) ON DELETE RESTRICT,
    tipo_movimiento    tipo_movimiento_inventario NOT NULL,
    cantidad           INT NOT NULL CHECK (cantidad <> 0),
    stock_resultante   INT NOT NULL CHECK (stock_resultante >= 0),
    referencia_id      UUID,
    notas              TEXT,
    usuario_id         UUID REFERENCES usuarios(id) ON DELETE SET NULL,
    creado_en          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE proveedores (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id     UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    nombre         VARCHAR(150) NOT NULL,
    contacto       VARCHAR(100),
    telefono       VARCHAR(30),
    correo         VARCHAR(255),
    nit            VARCHAR(50),
    direccion      VARCHAR(255),
    esta_activo    BOOLEAN NOT NULL DEFAULT true,
    creado_en      TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
    eliminado_en   TIMESTAMPTZ
);

CREATE TABLE compras_stock (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id         UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    establecimiento_id UUID NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    proveedor_id       UUID REFERENCES proveedores(id) ON DELETE SET NULL,
    numero_factura     VARCHAR(60),
    total_compra       NUMERIC(12,2) NOT NULL CHECK (total_compra >= 0),
    notas              TEXT,
    creado_en          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE detalle_compras_stock (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id      UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    compra_id       UUID NOT NULL REFERENCES compras_stock(id) ON DELETE CASCADE,
    producto_id     UUID NOT NULL REFERENCES productos(id) ON DELETE RESTRICT,
    cantidad        INT NOT NULL CHECK (cantidad > 0),
    costo_unitario  NUMERIC(12,2) NOT NULL CHECK (costo_unitario >= 0),
    subtotal        NUMERIC(12,2) NOT NULL CHECK (subtotal >= 0),
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE turnos_caja (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id         UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    establecimiento_id UUID NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    usuario_cajero_id  UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    monto_apertura     NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (monto_apertura >= 0),
    monto_esperado     NUMERIC(12,2),
    monto_cierre_real  NUMERIC(12,2),
    diferencia         NUMERIC(12,2),
    abierto_en         TIMESTAMPTZ NOT NULL DEFAULT now(),
    cerrado_en         TIMESTAMPTZ,
    observaciones      TEXT
);

CREATE TABLE gastos_establecimiento (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id         UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    establecimiento_id UUID NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    turno_caja_id      UUID REFERENCES turnos_caja(id) ON DELETE SET NULL,
    usuario_id         UUID REFERENCES usuarios(id) ON DELETE SET NULL,
    categoria          categoria_gasto NOT NULL,
    monto              NUMERIC(12,2) NOT NULL CHECK (monto > 0),
    descripcion        TEXT NOT NULL,
    comprobante_url    TEXT,
    fecha_gasto        TIMESTAMPTZ NOT NULL DEFAULT now(),
    creado_en          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_gastos_establecimiento_fecha ON gastos_establecimiento (establecimiento_id, fecha_gasto DESC);

-- ============================================================================
-- 14. MÓDULO FIDELIDAD Y CUPONES GLOBALES (REGLAS DEL SUPERADMIN)
-- ============================================================================
CREATE TABLE reglas_fidelidad (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id           UUID REFERENCES negocios(id) ON DELETE CASCADE, -- NULL = Regla global por defecto del SuperAdmin
    nombre               VARCHAR(150) NOT NULL,
    descripcion          TEXT,
    servicios_requeridos INT NOT NULL DEFAULT 15 CHECK (servicios_requeridos > 0),
    porcentaje_descuento NUMERIC(5,2) NOT NULL DEFAULT 100.00 CHECK (porcentaje_descuento > 0 AND porcentaje_descuento <= 100),
    financiado_por       financiador_cupon NOT NULL DEFAULT 'PLATAFORMA_SAAS',
    dias_vigencia        INT NOT NULL DEFAULT 60 CHECK (dias_vigencia > 0),
    aplica_cualquier_estab BOOLEAN NOT NULL DEFAULT true,
    esta_activo          BOOLEAN NOT NULL DEFAULT true,
    creado_en            TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE cupones (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo         VARCHAR(40) NOT NULL UNIQUE,
    regla_id       UUID REFERENCES reglas_fidelidad(id) ON DELETE SET NULL,
    negocio_id     UUID REFERENCES negocios(id) ON DELETE CASCADE, -- NULL si es cupón global redimible en cualquier establecimiento
    cliente_id     UUID NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
    financiado_por financiador_cupon NOT NULL DEFAULT 'PLATAFORMA_SAAS',
    porcentaje_descuento NUMERIC(5,2) NOT NULL DEFAULT 100.00 CHECK (porcentaje_descuento > 0 AND porcentaje_descuento <= 100),
    estado         estado_cupon NOT NULL DEFAULT 'DISPONIBLE',
    emitido_en     TIMESTAMPTZ NOT NULL DEFAULT now(),
    expira_en      TIMESTAMPTZ NOT NULL,
    canjeado_en    TIMESTAMPTZ
);

CREATE INDEX idx_cupones_cliente_disponibles ON cupones (cliente_id, estado) WHERE estado = 'DISPONIBLE';

CREATE TABLE ordenes_venta (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id         UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    establecimiento_id UUID NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    turno_caja_id      UUID REFERENCES turnos_caja(id) ON DELETE SET NULL,
    ticket_id          UUID REFERENCES tickets_cola(id) ON DELETE SET NULL,
    cliente_id         UUID REFERENCES clientes(id) ON DELETE SET NULL,
    cupon_id           UUID REFERENCES cupones(id) ON DELETE SET NULL,
    numero_comprobante VARCHAR(40) NOT NULL,
    subtotal           NUMERIC(12,2) NOT NULL CHECK (subtotal >= 0),
    descuento_total    NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (descuento_total >= 0),
    impuesto_total     NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (impuesto_total >= 0),
    total_cobrado      NUMERIC(12,2) NOT NULL CHECK (total_cobrado >= 0),
    ganancia_bruta     NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    estado_pago        estado_pago NOT NULL DEFAULT 'EXITOSO',
    creado_en          TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (establecimiento_id, numero_comprobante)
);

CREATE TABLE detalle_ordenes_venta (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id      UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    orden_id        UUID NOT NULL REFERENCES ordenes_venta(id) ON DELETE CASCADE,
    tipo_item       tipo_item_venta NOT NULL,
    servicio_id     UUID REFERENCES servicios(id) ON DELETE RESTRICT,
    producto_id     UUID REFERENCES productos(id) ON DELETE RESTRICT,
    empleado_id     UUID REFERENCES empleados(id) ON DELETE SET NULL,
    cantidad        INT NOT NULL DEFAULT 1 CHECK (cantidad > 0),
    precio_unitario NUMERIC(12,2) NOT NULL CHECK (precio_unitario >= 0),
    costo_unitario  NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (costo_unitario >= 0),
    subtotal_linea  NUMERIC(12,2) NOT NULL CHECK (subtotal_linea >= 0),
    ganancia_linea  NUMERIC(12,2) GENERATED ALWAYS AS ((precio_unitario - costo_unitario) * cantidad) STORED,
    CHECK (
        (tipo_item = 'SERVICIO' AND servicio_id IS NOT NULL AND producto_id IS NULL) OR
        (tipo_item = 'PRODUCTO' AND producto_id IS NOT NULL AND servicio_id IS NULL)
    )
);

CREATE TABLE pagos_clientes (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id         UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    establecimiento_id UUID NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    orden_id           UUID NOT NULL REFERENCES ordenes_venta(id) ON DELETE CASCADE,
    cliente_id         UUID REFERENCES clientes(id) ON DELETE SET NULL,
    tipo_pago          tipo_pago_cliente NOT NULL,
    monto              NUMERIC(12,2) NOT NULL CHECK (monto >= 0),
    moneda             CHAR(3) NOT NULL DEFAULT 'BOB',
    referencia_externa VARCHAR(120),
    estado_pago        estado_pago NOT NULL DEFAULT 'EXITOSO',
    pagado_en          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_pagos_clientes_fecha ON pagos_clientes (negocio_id, establecimiento_id, pagado_en DESC);

CREATE TABLE canjes_cupon (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cupon_id           UUID NOT NULL UNIQUE REFERENCES cupones(id) ON DELETE RESTRICT,
    negocio_id         UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    establecimiento_id UUID NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    orden_id           UUID NOT NULL REFERENCES ordenes_venta(id) ON DELETE CASCADE,
    monto_descontado   NUMERIC(12,2) NOT NULL CHECK (monto_descontado >= 0),
    requiere_reembolso_saas BOOLEAN NOT NULL DEFAULT false,
    reembolsado_saas   BOOLEAN NOT NULL DEFAULT false,
    canjeado_en        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 15. MÓDULO COMISIONES DE EMPLEADOS
-- ============================================================================
CREATE TABLE reglas_comision_empleado (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id          UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    empleado_id         UUID NOT NULL REFERENCES empleados(id) ON DELETE CASCADE,
    porcentaje_servicio NUMERIC(5,2) NOT NULL DEFAULT 50.00 CHECK (porcentaje_servicio BETWEEN 0 AND 100),
    porcentaje_producto NUMERIC(5,2) NOT NULL DEFAULT 10.00 CHECK (porcentaje_producto BETWEEN 0 AND 100),
    esta_activo         BOOLEAN NOT NULL DEFAULT true,
    creado_en           TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (empleado_id)
);

CREATE TABLE comisiones_generadas (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id       UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    empleado_id      UUID NOT NULL REFERENCES empleados(id) ON DELETE CASCADE,
    detalle_orden_id UUID NOT NULL REFERENCES detalle_ordenes_venta(id) ON DELETE CASCADE,
    monto_base       NUMERIC(12,2) NOT NULL,
    porcentaje       NUMERIC(5,2) NOT NULL,
    monto_comision   NUMERIC(12,2) NOT NULL CHECK (monto_comision >= 0),
    esta_pagada      BOOLEAN NOT NULL DEFAULT false,
    liquidacion_id   UUID,
    creado_en        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE liquidaciones_comision (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id         UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    establecimiento_id UUID NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    empleado_id        UUID NOT NULL REFERENCES empleados(id) ON DELETE CASCADE,
    periodo_inicio     DATE NOT NULL,
    periodo_fin        DATE NOT NULL,
    total_comisiones   NUMERIC(12,2) NOT NULL CHECK (total_comisiones >= 0),
    monto_pagado       NUMERIC(12,2) NOT NULL CHECK (monto_pagado >= 0),
    tipo_pago          tipo_pago_cliente NOT NULL,
    referencia_pago    VARCHAR(120),
    observaciones      TEXT,
    pagado_en          TIMESTAMPTZ NOT NULL DEFAULT now(),
    creado_en          TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE comisiones_generadas
ADD CONSTRAINT fk_comisiones_liquidacion
FOREIGN KEY (liquidacion_id) REFERENCES liquidaciones_comision(id) ON DELETE SET NULL;

-- ============================================================================
-- 16. MÓDULO CALIFICACIONES Y REPUTACIÓN
-- ============================================================================
CREATE TABLE calificaciones (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id         UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    establecimiento_id UUID NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    ticket_id          UUID NOT NULL UNIQUE REFERENCES tickets_cola(id) ON DELETE RESTRICT,
    cliente_id         UUID NOT NULL REFERENCES clientes(id) ON DELETE RESTRICT,
    empleado_id        UUID NOT NULL REFERENCES empleados(id) ON DELETE RESTRICT,
    puntuacion         SMALLINT NOT NULL CHECK (puntuacion BETWEEN 1 AND 5),
    comentario         TEXT,
    estado_moderacion  estado_moderacion NOT NULL DEFAULT 'APROBADO',
    moderado_en        TIMESTAMPTZ,
    creado_en          TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 17. MÓDULO SOCIAL: GALERÍA TIPO TIKTOK, COMENTARIOS Y SEGUIDORES
-- ============================================================================
CREATE TABLE publicaciones (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id         UUID NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
    establecimiento_id UUID NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    empleado_id        UUID REFERENCES empleados(id) ON DELETE SET NULL,
    tipo_media         tipo_media_publicacion NOT NULL,
    url_media          TEXT NOT NULL,
    url_miniatura      TEXT,
    duracion_seg       INT CHECK (duracion_seg > 0),
    descripcion        TEXT,
    etiquetas          TEXT[],
    conteo_likes       INT NOT NULL DEFAULT 0 CHECK (conteo_likes >= 0),
    conteo_comentarios INT NOT NULL DEFAULT 0 CHECK (conteo_comentarios >= 0),
    conteo_vistas      INT NOT NULL DEFAULT 0 CHECK (conteo_vistas >= 0),
    estado_moderacion  estado_moderacion NOT NULL DEFAULT 'APROBADO',
    creado_en          TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en     TIMESTAMPTZ NOT NULL DEFAULT now(),
    eliminado_en       TIMESTAMPTZ
);

CREATE INDEX idx_publicaciones_feed ON publicaciones (creado_en DESC) WHERE eliminado_en IS NULL AND estado_moderacion = 'APROBADO';

CREATE TABLE reacciones_publicacion (
    publicacion_id UUID NOT NULL REFERENCES publicaciones(id) ON DELETE CASCADE,
    usuario_id     UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    creado_en      TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (publicacion_id, usuario_id)
);

CREATE TABLE comentarios_publicacion (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    publicacion_id      UUID NOT NULL REFERENCES publicaciones(id) ON DELETE CASCADE,
    usuario_id          UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    comentario_padre_id UUID REFERENCES comentarios_publicacion(id) ON DELETE CASCADE,
    contenido           TEXT NOT NULL,
    estado_moderacion   estado_moderacion NOT NULL DEFAULT 'APROBADO',
    creado_en           TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en      TIMESTAMPTZ NOT NULL DEFAULT now(),
    eliminado_en        TIMESTAMPTZ
);

CREATE TABLE seguidores_establecimiento (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cliente_id             UUID NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
    establecimiento_id     UUID NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    empleado_id            UUID REFERENCES empleados(id) ON DELETE CASCADE,
    notificar_publicaciones BOOLEAN NOT NULL DEFAULT true,
    notificar_promociones  BOOLEAN NOT NULL DEFAULT true,
    creado_en              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_seguidor_establecimiento
ON seguidores_establecimiento (cliente_id, establecimiento_id, COALESCE(empleado_id, '00000000-0000-0000-0000-000000000000'::UUID));

-- ============================================================================
-- 18. MÓDULO NOTIFICACIONES Y AUDITORÍA GLOBAL
-- ============================================================================
CREATE TABLE dispositivos_usuario (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id         UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    token_push         TEXT NOT NULL UNIQUE,
    plataforma         plataforma_dispositivo NOT NULL,
    modelo_dispositivo VARCHAR(100),
    ultimo_uso_en      TIMESTAMPTZ NOT NULL DEFAULT now(),
    esta_activo        BOOLEAN NOT NULL DEFAULT true,
    creado_en          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_dispositivos_usuario_activo ON dispositivos_usuario (usuario_id) WHERE esta_activo = true;

CREATE TABLE notificaciones (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id   UUID REFERENCES negocios(id) ON DELETE CASCADE,
    usuario_id   UUID REFERENCES usuarios(id) ON DELETE CASCADE,
    ticket_id    UUID REFERENCES tickets_cola(id) ON DELETE SET NULL,
    tipo_evento  evento_notificacion NOT NULL,
    canal        canal_notificacion NOT NULL,
    destinatario VARCHAR(255) NOT NULL,
    titulo       VARCHAR(200) NOT NULL,
    cuerpo       TEXT NOT NULL,
    datos_extra  JSONB,
    estado       estado_notificacion NOT NULL DEFAULT 'PENDIENTE',
    enviado_en   TIMESTAMPTZ,
    leido_en     TIMESTAMPTZ,
    creado_en    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notificaciones_usuario_no_leidas ON notificaciones (usuario_id, creado_en DESC) WHERE leido_en IS NULL;

CREATE TABLE auditoria_logs (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id       UUID,
    usuario_id       UUID,
    accion           VARCHAR(30) NOT NULL,
    tabla_afectada   VARCHAR(80) NOT NULL,
    registro_id      UUID,
    datos_anteriores JSONB,
    datos_nuevos     JSONB,
    ip_origen        INET,
    creado_en        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_auditoria_tabla_fecha ON auditoria_logs (tabla_afectada, creado_en DESC);
CREATE INDEX idx_auditoria_negocio_fecha ON auditoria_logs (negocio_id, creado_en DESC) WHERE negocio_id IS NOT NULL;

-- ============================================================================
-- 18.1 MÓDULO OUTBOX TRANSACCIONAL (SINCRONIZACIÓN REDIS) E IDEMPOTENCIA
-- ============================================================================
CREATE TABLE eventos_outbox (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    secuencia     BIGINT GENERATED ALWAYS AS IDENTITY,
    negocio_id    UUID,
    agregado_tipo VARCHAR(60) NOT NULL,
    agregado_id   UUID NOT NULL,
    canal_redis   VARCHAR(150) NOT NULL,
    tipo_evento   VARCHAR(80) NOT NULL,
    payload       JSONB NOT NULL,
    estado        estado_outbox NOT NULL DEFAULT 'PENDIENTE',
    reintentos    INT NOT NULL DEFAULT 0 CHECK (reintentos >= 0),
    ultimo_error  TEXT,
    creado_en     TIMESTAMPTZ NOT NULL DEFAULT now(),
    procesado_en  TIMESTAMPTZ
);

CREATE INDEX idx_outbox_pendientes ON eventos_outbox (secuencia ASC) WHERE estado = 'PENDIENTE';

CREATE TABLE claves_idempotencia (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    negocio_id         UUID REFERENCES negocios(id) ON DELETE CASCADE,
    usuario_id         UUID REFERENCES usuarios(id) ON DELETE CASCADE,
    clave_idempotencia VARCHAR(120) NOT NULL,
    ruta_endpoint      VARCHAR(150) NOT NULL,
    codigo_estado      SMALLINT NOT NULL,
    respuesta_json     JSONB NOT NULL,
    creado_en          TIMESTAMPTZ NOT NULL DEFAULT now(),
    expira_en          TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '24 hours'),
    UNIQUE (clave_idempotencia, ruta_endpoint)
);

CREATE INDEX idx_idempotencia_expiracion ON claves_idempotencia (expira_en);

-- ============================================================================
-- 19. FUNCIONES DE NEGOCIO, POSTGIS, CUOTAS Y TRIGGERS
-- ============================================================================

-- 19.1 Búsqueda geoespacial PostGIS (establecimientos cercanos con conteo de cola)
CREATE OR REPLACE FUNCTION buscar_establecimientos_cercanos(
    p_latitud      NUMERIC,
    p_longitud     NUMERIC,
    p_radio_metros INT DEFAULT 5000,
    p_servicio_id  UUID DEFAULT NULL,
    p_limite       INT DEFAULT 20
) RETURNS TABLE (
    establecimiento_id    UUID,
    negocio_id            UUID,
    nombre                VARCHAR,
    direccion             VARCHAR,
    distancia_metros      DOUBLE PRECISION,
    calificacion_promedio NUMERIC,
    cantidad_resenas      INT,
    personas_en_cola      BIGINT
) AS $$
DECLARE
    v_punto GEOGRAPHY := ST_SetSRID(ST_MakePoint(p_longitud::double precision, p_latitud::double precision), 4326)::geography;
BEGIN
    RETURN QUERY
    SELECT
        e.id,
        e.negocio_id,
        e.nombre,
        e.direccion,
        ROUND(ST_Distance(e.ubicacion, v_punto)::numeric, 2)::double precision AS distancia_metros,
        e.calificacion_promedio,
        e.cantidad_resenas,
        (
            SELECT COUNT(*)
            FROM tickets_cola t
            WHERE t.establecimiento_id = e.id
              AND t.fecha_cola = (now() AT TIME ZONE e.zona_horaria)::date
              AND t.estado IN ('ESPERANDO', 'LLAMADO')
        ) AS personas_en_cola
    FROM establecimientos e
    JOIN negocios n ON n.id = e.negocio_id
    WHERE e.esta_activo = true
      AND e.eliminado_en IS NULL
      AND n.estado = 'ACTIVO'
      AND n.eliminado_en IS NULL
      AND ST_DWithin(e.ubicacion, v_punto, p_radio_metros)
      AND (
          p_servicio_id IS NULL OR EXISTS (
              SELECT 1 FROM servicios_establecimiento se
              WHERE se.establecimiento_id = e.id AND se.servicio_id = p_servicio_id AND se.esta_activo = true
          )
      )
    ORDER BY ST_Distance(e.ubicacion, v_punto) ASC, e.calificacion_promedio DESC
    LIMIT p_limite;
END;
$$ LANGUAGE plpgsql STABLE;

-- 19.2 Resolver tarifa y duración de servicio
CREATE OR REPLACE FUNCTION resolver_condiciones_servicio(
    p_establecimiento_id UUID,
    p_empleado_id        UUID,
    p_servicio_id        UUID
) RETURNS TABLE (precio_efectivo NUMERIC(12,2), duracion_efectiva_min INT) AS $$
BEGIN
    RETURN QUERY
    SELECT
        COALESCE(semp.precio_personalizado, sest.precio_personalizado, s.precio_base),
        COALESCE(semp.duracion_personalizada_min, sest.duracion_personalizada_min, s.duracion_base_min)
    FROM servicios s
    LEFT JOIN servicios_establecimiento sest
        ON sest.servicio_id = s.id AND sest.establecimiento_id = p_establecimiento_id AND sest.esta_activo = true
    LEFT JOIN servicios_empleado semp
        ON semp.servicio_id = s.id AND semp.empleado_id = p_empleado_id AND semp.esta_activo = true
    WHERE s.id = p_servicio_id AND s.eliminado_en IS NULL AND s.esta_activo = true;
END;
$$ LANGUAGE plpgsql STABLE;

-- 19.3 Validación de cuotas del SuperAdmin por plan + extras
CREATE OR REPLACE FUNCTION trg_validar_cuota_plan() RETURNS TRIGGER AS $$
DECLARE
    v_limite INT;
    v_actual INT;
BEGIN
    IF TG_TABLE_NAME = 'establecimientos' THEN
        SELECT (p.max_establecimientos + s.extra_establecimientos) INTO v_limite
        FROM suscripciones_negocio s
        JOIN planes_suscripcion p ON p.id = s.plan_id
        WHERE s.negocio_id = NEW.negocio_id AND s.estado IN ('PRUEBA', 'ACTIVA', 'MORA')
        LIMIT 1;

        IF v_limite IS NOT NULL THEN
            SELECT COUNT(*) INTO v_actual FROM establecimientos WHERE negocio_id = NEW.negocio_id AND eliminado_en IS NULL;
            IF v_actual >= v_limite THEN
                RAISE EXCEPTION 'Límite de establecimientos alcanzado para su plan actual (%)', v_limite;
            END IF;
        END IF;
    ELSIF TG_TABLE_NAME = 'empleados' THEN
        SELECT (p.max_empleados + s.extra_empleados) INTO v_limite
        FROM suscripciones_negocio s
        JOIN planes_suscripcion p ON p.id = s.plan_id
        WHERE s.negocio_id = NEW.negocio_id AND s.estado IN ('PRUEBA', 'ACTIVA', 'MORA')
        LIMIT 1;

        IF v_limite IS NOT NULL THEN
            SELECT COUNT(*) INTO v_actual FROM empleados WHERE negocio_id = NEW.negocio_id AND eliminado_en IS NULL;
            IF v_actual >= v_limite THEN
                RAISE EXCEPTION 'Límite de empleados alcanzado para su plan actual (%)', v_limite;
            END IF;
        END IF;
    ELSIF TG_TABLE_NAME = 'productos' THEN
        SELECT (p.max_productos + s.extra_productos) INTO v_limite
        FROM suscripciones_negocio s
        JOIN planes_suscripcion p ON p.id = s.plan_id
        WHERE s.negocio_id = NEW.negocio_id AND s.estado IN ('PRUEBA', 'ACTIVA', 'MORA')
        LIMIT 1;

        IF v_limite IS NOT NULL THEN
            SELECT COUNT(*) INTO v_actual FROM productos WHERE negocio_id = NEW.negocio_id AND eliminado_en IS NULL;
            IF v_actual >= v_limite THEN
                RAISE EXCEPTION 'Límite de productos alcanzado para su plan actual (%)', v_limite;
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER validar_cuota_establecimientos_bi BEFORE INSERT ON establecimientos FOR EACH ROW EXECUTE FUNCTION trg_validar_cuota_plan();
CREATE TRIGGER validar_cuota_empleados_bi BEFORE INSERT ON empleados FOR EACH ROW EXECUTE FUNCTION trg_validar_cuota_plan();
CREATE TRIGGER validar_cuota_productos_bi BEFORE INSERT ON productos FOR EACH ROW EXECUTE FUNCTION trg_validar_cuota_plan();

-- 19.4 Historial de estados de ticket + evaluación automática de fidelidad (15 cortes = cupón gratis)
CREATE OR REPLACE FUNCTION trg_registrar_estado_ticket() RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO historial_estados_ticket (negocio_id, ticket_id, estado_anterior, estado_nuevo, cambiado_por_usuario_id)
        VALUES (NEW.negocio_id, NEW.id, NULL, NEW.estado, app_usuario_actual_id());
    ELSIF TG_OP = 'UPDATE' AND OLD.estado IS DISTINCT FROM NEW.estado THEN
        INSERT INTO historial_estados_ticket (negocio_id, ticket_id, estado_anterior, estado_nuevo, cambiado_por_usuario_id, motivo)
        VALUES (NEW.negocio_id, NEW.id, OLD.status_anterior, NEW.estado, app_usuario_actual_id(), NEW.motivo_cancelacion);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Fix typo in trigger function above immediately before creating trigger
CREATE OR REPLACE FUNCTION trg_registrar_estado_ticket() RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO historial_estados_ticket (negocio_id, ticket_id, estado_anterior, estado_nuevo, cambiado_por_usuario_id)
        VALUES (NEW.negocio_id, NEW.id, NULL, NEW.estado, app_usuario_actual_id());
    ELSIF TG_OP = 'UPDATE' AND OLD.estado IS DISTINCT FROM NEW.estado THEN
        INSERT INTO historial_estados_ticket (negocio_id, ticket_id, estado_anterior, estado_nuevo, cambiado_por_usuario_id, motivo)
        VALUES (NEW.negocio_id, NEW.id, OLD.estado, NEW.estado, app_usuario_actual_id(), NEW.motivo_cancelacion);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER registrar_estado_ticket_aiu
AFTER INSERT OR UPDATE OF estado ON tickets_cola
FOR EACH ROW EXECUTE FUNCTION trg_registrar_estado_ticket();

CREATE OR REPLACE FUNCTION trg_evaluar_fidelidad_ticket() RETURNS TRIGGER
SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    v_regla RECORD;
    v_total_completados INT;
    v_usuario_id UUID;
    v_correo VARCHAR;
BEGIN
    IF NEW.estado = 'COMPLETADO' AND (OLD.estado IS DISTINCT FROM 'COMPLETADO') AND NEW.cliente_id IS NOT NULL THEN
        FOR v_regla IN
            SELECT * FROM reglas_fidelidad
            WHERE esta_activo = true
              AND (negocio_id IS NULL OR negocio_id = NEW.negocio_id)
        LOOP
            -- Si la regla es global, cuenta en toda la plataforma; si es por negocio, solo en ese negocio
            SELECT COUNT(*) INTO v_total_completados
            FROM tickets_cola
            WHERE cliente_id = NEW.cliente_id
              AND estado = 'COMPLETADO'
              AND (v_regla.negocio_id IS NULL OR negocio_id = v_regla.negocio_id);

            IF v_total_completados > 0 AND (v_total_completados % v_regla.servicios_requeridos) = 0 THEN
                INSERT INTO cupones (
                    codigo, regla_id, negocio_id, cliente_id, financiado_por,
                    porcentaje_descuento, estado, expira_en
                ) VALUES (
                    'FREE-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::text, '-', ''), 1, 8)),
                    v_regla.id,
                    CASE WHEN v_regla.aplica_cualquier_estab THEN NULL ELSE NEW.negocio_id END,
                    NEW.cliente_id,
                    v_regla.financiado_por,
                    v_regla.porcentaje_descuento,
                    'DISPONIBLE',
                    now() + (v_regla.dias_vigencia || ' days')::interval
                );

                SELECT u.id, u.correo INTO v_usuario_id, v_correo
                FROM clientes c JOIN usuarios u ON u.id = c.usuario_id
                WHERE c.id = NEW.cliente_id;

                IF v_usuario_id IS NOT NULL THEN
                    INSERT INTO notificaciones (
                        negocio_id, usuario_id, ticket_id, tipo_evento, canal, destinatario, titulo, cuerpo
                    ) VALUES (
                        NEW.negocio_id, v_usuario_id, NEW.id, 'CUPON_OTORGADO', 'EN_APP', v_correo,
                        '¡Ganaste un corte gratis!',
                        'Completaste ' || v_regla.servicios_requeridos || ' atenciones. Tienes un cupón disponible para cualquier establecimiento.'
                    );
                END IF;
            END IF;
        END LOOP;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER evaluar_fidelidad_ticket_au
AFTER UPDATE OF estado ON tickets_cola
FOR EACH ROW EXECUTE FUNCTION trg_evaluar_fidelidad_ticket();

-- 19.5 Triggers de calificaciones y contadores sociales
CREATE OR REPLACE FUNCTION trg_verificar_calificacion() RETURNS TRIGGER AS $$
DECLARE
    v_estado_ticket  estado_ticket;
    v_cliente_ticket UUID;
BEGIN
    SELECT estado, cliente_id INTO v_estado_ticket, v_cliente_ticket
    FROM tickets_cola WHERE id = NEW.ticket_id;

    IF v_estado_ticket IS DISTINCT FROM 'COMPLETADO' THEN
        RAISE EXCEPTION 'Solo se pueden calificar tickets con estado COMPLETADO';
    END IF;

    IF v_cliente_ticket IS DISTINCT FROM NEW.cliente_id THEN
        RAISE EXCEPTION 'El cliente no corresponde al ticket calificado';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER verificar_calificacion_bi
BEFORE INSERT ON calificaciones
FOR EACH ROW EXECUTE FUNCTION trg_verificar_calificacion();

CREATE OR REPLACE FUNCTION trg_actualizar_promedio_establecimiento() RETURNS TRIGGER
SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    v_establecimiento_id UUID;
BEGIN
    v_establecimiento_id := COALESCE(NEW.establecimiento_id, OLD.establecimiento_id);
    UPDATE establecimientos e
    SET
        calificacion_promedio = COALESCE((
            SELECT ROUND(AVG(c.puntuacion)::numeric, 2)
            FROM calificaciones c
            WHERE c.establecimiento_id = v_establecimiento_id AND c.estado_moderacion = 'APROBADO'
        ), 0.00),
        cantidad_resenas = (
            SELECT COUNT(*)
            FROM calificaciones c
            WHERE c.establecimiento_id = v_establecimiento_id AND c.estado_moderacion = 'APROBADO'
        )
    WHERE e.id = v_establecimiento_id;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER actualizar_promedio_establecimiento_aiud
AFTER INSERT OR UPDATE OF puntuacion, estado_moderacion OR DELETE ON calificaciones
FOR EACH ROW EXECUTE FUNCTION trg_actualizar_promedio_establecimiento();

CREATE OR REPLACE FUNCTION trg_contadores_sociales() RETURNS TRIGGER
SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
    IF TG_TABLE_NAME = 'reacciones_publicacion' THEN
        IF TG_OP = 'INSERT' THEN
            UPDATE publicaciones SET conteo_likes = conteo_likes + 1 WHERE id = NEW.publicacion_id;
        ELSIF TG_OP = 'DELETE' THEN
            UPDATE publicaciones SET conteo_likes = GREATEST(0, conteo_likes - 1) WHERE id = OLD.publicacion_id;
        END IF;
    ELSIF TG_TABLE_NAME = 'comentarios_publicacion' THEN
        IF TG_OP = 'INSERT' THEN
            UPDATE publicaciones SET conteo_comentarios = conteo_comentarios + 1 WHERE id = NEW.publicacion_id;
        ELSIF TG_OP = 'DELETE' THEN
            UPDATE publicaciones SET conteo_comentarios = GREATEST(0, conteo_comentarios - 1) WHERE id = OLD.publicacion_id;
        END IF;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER contadores_likes_aid AFTER INSERT OR DELETE ON reacciones_publicacion FOR EACH ROW EXECUTE FUNCTION trg_contadores_sociales();
CREATE TRIGGER contadores_comentarios_aid AFTER INSERT OR DELETE ON comentarios_publicacion FOR EACH ROW EXECUTE FUNCTION trg_contadores_sociales();

-- 19.6 Trigger genérico de auditoría global (auditoria_logs)
CREATE OR REPLACE FUNCTION trg_auditar_cambios() RETURNS TRIGGER
SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    v_negocio_id UUID := NULL;
    v_registro_id UUID := NULL;
    v_old JSONB := NULL;
    v_new JSONB := NULL;
BEGIN
    IF TG_OP IN ('UPDATE', 'DELETE') THEN
        v_old := to_jsonb(OLD);
        v_registro_id := (v_old->>'id')::UUID;
        v_negocio_id := COALESCE(NULLIF(v_old->>'negocio_id', '')::UUID, app_negocio_actual_id());
    END IF;
    IF TG_OP IN ('INSERT', 'UPDATE') THEN
        v_new := to_jsonb(NEW);
        v_registro_id := COALESCE(v_registro_id, (v_new->>'id')::UUID);
        v_negocio_id := COALESCE(NULLIF(v_new->>'negocio_id', '')::UUID, v_negocio_id, app_negocio_actual_id());
    END IF;

    INSERT INTO auditoria_logs (negocio_id, usuario_id, accion, tabla_afectada, registro_id, datos_anteriores, datos_nuevos)
    VALUES (v_negocio_id, app_usuario_actual_id(), TG_OP, TG_TABLE_NAME, v_registro_id, v_old, v_new);

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'negocios', 'establecimientos', 'empleados', 'servicios', 'productos',
        'suscripciones_negocio', 'reglas_fidelidad', 'cupones',
        'ordenes_venta', 'pagos_clientes', 'tickets_cola'
    ]
    LOOP
        EXECUTE format(
            'CREATE TRIGGER auditar_%I_aiud AFTER INSERT OR UPDATE OR DELETE ON %I FOR EACH ROW EXECUTE FUNCTION trg_auditar_cambios()',
            t, t
        );
    END LOOP;
END;
$$;

-- Trigger Transactional Outbox para colas en tiempo real (Redis Pub/Sub)
CREATE OR REPLACE FUNCTION trg_emitir_outbox_cola() RETURNS TRIGGER
SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    v_canal TEXT := 'cola:' || NEW.establecimiento_id::text || ':' || NEW.empleado_id::text;
    v_evento_id UUID;
BEGIN
    INSERT INTO eventos_outbox (negocio_id, agregado_tipo, agregado_id, canal_redis, tipo_evento, payload)
    VALUES (
        NEW.negocio_id,
        'TICKET_COLA',
        NEW.id,
        v_canal,
        CASE WHEN TG_OP = 'INSERT' THEN 'TICKET_CREADO' ELSE 'TICKET_ACTUALIZADO' END,
        jsonb_build_object(
            'ticket_id', NEW.id,
            'establecimiento_id', NEW.establecimiento_id,
            'empleado_id', NEW.empleado_id,
            'numero_ticket', NEW.numero_ticket,
            'estado', NEW.estado,
            'posicion_cola', NEW.posicion_cola,
            'inicio_estimado_en', NEW.inicio_estimado_en,
            'fin_estimado_en', NEW.fin_estimado_en
        )
    ) RETURNING id INTO v_evento_id;

    PERFORM pg_notify('outbox_eventos', v_evento_id::text);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER emitir_outbox_cola_aiu
AFTER INSERT OR UPDATE OF estado, posicion_cola, inicio_estimado_en ON tickets_cola
FOR EACH ROW EXECUTE FUNCTION trg_emitir_outbox_cola();

-- 19.7 Triggers de integridad financiera, inventario y canje de cupones
CREATE OR REPLACE FUNCTION trg_sincronizar_totales_orden() RETURNS TRIGGER
SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    v_orden_id UUID := COALESCE(NEW.orden_id, OLD.orden_id);
BEGIN
    UPDATE ordenes_venta o
    SET
        subtotal = COALESCE((SELECT SUM(d.subtotal_linea) FROM detalle_ordenes_venta d WHERE d.orden_id = v_orden_id), 0.00),
        ganancia_bruta = COALESCE((SELECT SUM(d.ganancia_linea) FROM detalle_ordenes_venta d WHERE d.orden_id = v_orden_id), 0.00),
        total_cobrado = GREATEST(0.00,
            COALESCE((SELECT SUM(d.subtotal_linea) FROM detalle_ordenes_venta d WHERE d.orden_id = v_orden_id), 0.00)
            - o.descuento_total + o.impuesto_total
        )
    WHERE o.id = v_orden_id;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER sincronizar_totales_orden_aiud
AFTER INSERT OR UPDATE OR DELETE ON detalle_ordenes_venta
FOR EACH ROW EXECUTE FUNCTION trg_sincronizar_totales_orden();

CREATE OR REPLACE FUNCTION trg_descontar_inventario_venta() RETURNS TRIGGER
SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    v_controla_stock   BOOLEAN;
    v_establecimiento  UUID;
    v_stock_nuevo      INT;
BEGIN
    IF NEW.tipo_item = 'PRODUCTO' THEN
        SELECT controla_stock INTO v_controla_stock FROM productos WHERE id = NEW.producto_id;
        IF COALESCE(v_controla_stock, false) THEN
            SELECT establecimiento_id INTO v_establecimiento FROM ordenes_venta WHERE id = NEW.orden_id;

            UPDATE inventario_establecimiento
            SET stock_actual = stock_actual - NEW.cantidad, actualizado_en = now()
            WHERE establecimiento_id = v_establecimiento AND producto_id = NEW.producto_id
            RETURNING stock_actual INTO v_stock_nuevo;

            IF NOT FOUND THEN
                RAISE EXCEPTION 'El producto % no tiene registro de inventario en el establecimiento %', NEW.producto_id, v_establecimiento;
            END IF;

            INSERT INTO movimientos_inventario (
                negocio_id, establecimiento_id, producto_id, tipo_movimiento, cantidad, stock_resultante, referencia_id, usuario_id
            ) VALUES (
                NEW.negocio_id, v_establecimiento, NEW.producto_id, 'SALIDA_VENTA', -NEW.cantidad, v_stock_nuevo, NEW.orden_id, app_usuario_actual_id()
            );
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER descontar_inventario_venta_bi
BEFORE INSERT ON detalle_ordenes_venta
FOR EACH ROW EXECUTE FUNCTION trg_descontar_inventario_venta();

CREATE OR REPLACE FUNCTION trg_procesar_canje_cupon() RETURNS TRIGGER
SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    v_cupon RECORD;
BEGIN
    SELECT * INTO v_cupon FROM cupones WHERE id = NEW.cupon_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Cupón no encontrado';
    END IF;
    IF v_cupon.estado <> 'DISPONIBLE' THEN
        RAISE EXCEPTION 'El cupón % no está disponible (estado actual: %)', v_cupon.codigo, v_cupon.estado;
    END IF;
    IF v_cupon.expira_en < now() THEN
        UPDATE cupones SET estado = 'EXPIRADO' WHERE id = v_cupon.id;
        RAISE EXCEPTION 'El cupón % está expirado', v_cupon.codigo;
    END IF;
    IF v_cupon.negocio_id IS NOT NULL AND v_cupon.negocio_id <> NEW.negocio_id THEN
        RAISE EXCEPTION 'El cupón % no es válido para este negocio', v_cupon.codigo;
    END IF;

    UPDATE cupones SET estado = 'CANJEADO', canjeado_en = now() WHERE id = v_cupon.id;
    NEW.requiere_reembolso_saas := (v_cupon.financiado_por = 'PLATAFORMA_SAAS');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER procesar_canje_cupon_bi
BEFORE INSERT ON canjes_cupon
FOR EACH ROW EXECUTE FUNCTION trg_procesar_canje_cupon();

CREATE OR REPLACE FUNCTION trg_incrementar_inventario_compra() RETURNS TRIGGER
SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    v_establecimiento UUID;
    v_stock_nuevo     INT;
BEGIN
    SELECT establecimiento_id INTO v_establecimiento FROM compras_stock WHERE id = NEW.compra_id;

    INSERT INTO inventario_establecimiento (negocio_id, establecimiento_id, producto_id, stock_actual)
    VALUES (NEW.negocio_id, v_establecimiento, NEW.producto_id, NEW.cantidad)
    ON CONFLICT (establecimiento_id, producto_id)
    DO UPDATE SET stock_actual = inventario_establecimiento.stock_actual + EXCLUDED.stock_actual, actualizado_en = now()
    RETURNING stock_actual INTO v_stock_nuevo;

    INSERT INTO movimientos_inventario (
        negocio_id, establecimiento_id, producto_id, tipo_movimiento, cantidad, stock_resultante, referencia_id, usuario_id
    ) VALUES (
        NEW.negocio_id, v_establecimiento, NEW.producto_id, 'ENTRADA', NEW.cantidad, v_stock_nuevo, NEW.compra_id, app_usuario_actual_id()
    );

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER incrementar_inventario_compra_ai
AFTER INSERT ON detalle_compras_stock
FOR EACH ROW EXECUTE FUNCTION trg_incrementar_inventario_compra();

-- 19.8 Índices de Foreign Keys operativas de alto tráfico
CREATE INDEX idx_ticket_servicios_ticket ON ticket_servicios (ticket_id);
CREATE INDEX idx_detalle_orden_orden ON detalle_ordenes_venta (orden_id);
CREATE INDEX idx_pagos_clientes_orden ON pagos_clientes (orden_id);
CREATE INDEX idx_movimientos_inv_producto ON movimientos_inventario (establecimiento_id, producto_id, creado_en DESC);
CREATE INDEX idx_comisiones_empleado ON comisiones_generadas (empleado_id, esta_pagada);
CREATE INDEX idx_comentarios_publicacion ON comentarios_publicacion (publicacion_id, creado_en DESC) WHERE eliminado_en IS NULL;
CREATE INDEX idx_publicaciones_estab ON publicaciones (establecimiento_id, creado_en DESC) WHERE eliminado_en IS NULL;
CREATE INDEX idx_seguidores_estab ON seguidores_establecimiento (establecimiento_id);
CREATE INDEX idx_citas_estab_fecha ON citas_programadas (establecimiento_id, inicio_programado);
CREATE INDEX idx_miembros_negocio_usuario ON miembros_negocio (usuario_id, esta_activo);

-- 19.9 Triggers genéricos de actualizado_en
DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'paises', 'departamentos', 'ciudades', 'usuarios', 'negocios', 'establecimientos',
        'roles', 'miembros_negocio', 'planes_suscripcion', 'suscripciones_negocio',
        'empleados', 'categorias_servicio', 'servicios', 'servicios_establecimiento', 'servicios_empleado',
        'horarios_empleado', 'ausencias_empleado', 'clientes', 'citas_programadas', 'tickets_cola',
        'categorias_producto', 'productos', 'reglas_fidelidad', 'calificaciones',
        'publicaciones', 'comentarios_publicacion', 'proveedores'
    ]
    LOOP
        EXECUTE format(
            'CREATE TRIGGER trg_actualizado_en_%I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION trg_actualizar_fecha_modificacion()',
            t, t
        );
    END LOOP;
END;
$$;

-- ============================================================================
-- 20. POLÍTICAS ROW LEVEL SECURITY (RLS) MULTI-TENANT
-- ============================================================================
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'saas_app') THEN
        CREATE ROLE saas_app NOLOGIN;
    END IF;
END;
$$;

GRANT USAGE ON SCHEMA public TO saas_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO saas_app;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO saas_app;

DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'fotos_establecimiento', 'miembros_negocio', 'empleados', 'empleado_establecimientos',
        'categorias_servicio', 'servicios', 'servicios_establecimiento', 'servicios_empleado',
        'horarios_empleado', 'ausencias_empleado', 'feriados_establecimiento',
        'citas_programadas', 'ticket_servicios', 'historial_estados_ticket',
        'estadisticas_duracion_servicio', 'suscripciones_negocio', 'pagos_saas',
        'categorias_producto', 'productos', 'inventario_establecimiento', 'movimientos_inventario',
        'proveedores', 'compras_stock', 'detalle_compras_stock', 'gastos_establecimiento',
        'turnos_caja', 'ordenes_venta', 'detalle_ordenes_venta', 'pagos_clientes',
        'canjes_cupon', 'reglas_comision_empleado', 'comisiones_generadas', 'liquidaciones_comision'
    ]
    LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
        EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
        EXECUTE format(
            'CREATE POLICY aislamiento_tenant_%I ON %I
             USING (app_es_admin_global() OR negocio_id = app_negocio_actual_id())
             WITH CHECK (app_es_admin_global() OR negocio_id = app_negocio_actual_id())',
            t, t
        );
    END LOOP;
END;
$$;

ALTER TABLE negocios ENABLE ROW LEVEL SECURITY;
ALTER TABLE negocios FORCE ROW LEVEL SECURITY;
CREATE POLICY negocios_lectura_publica ON negocios FOR SELECT USING (estado = 'ACTIVO' AND eliminado_en IS NULL);
CREATE POLICY negocios_gestion_tenant ON negocios FOR ALL
USING (app_es_admin_global() OR id = app_negocio_actual_id())
WITH CHECK (app_es_admin_global() OR id = app_negocio_actual_id());

ALTER TABLE establecimientos ENABLE ROW LEVEL SECURITY;
ALTER TABLE establecimientos FORCE ROW LEVEL SECURITY;
CREATE POLICY establecimientos_lectura_publica ON establecimientos FOR SELECT USING (esta_activo = true AND eliminado_en IS NULL);
CREATE POLICY establecimientos_gestion_tenant ON establecimientos FOR ALL
USING (app_es_admin_global() OR negocio_id = app_negocio_actual_id())
WITH CHECK (app_es_admin_global() OR negocio_id = app_negocio_actual_id());

ALTER TABLE tickets_cola ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets_cola FORCE ROW LEVEL SECURITY;
CREATE POLICY tickets_cola_aislamiento ON tickets_cola FOR ALL
USING (
    app_es_admin_global()
    OR negocio_id = app_negocio_actual_id()
    OR cliente_id IN (SELECT c.id FROM clientes c WHERE c.usuario_id = app_usuario_actual_id())
)
WITH CHECK (
    app_es_admin_global()
    OR negocio_id = app_negocio_actual_id()
    OR cliente_id IN (SELECT c.id FROM clientes c WHERE c.usuario_id = app_usuario_actual_id())
);

ALTER TABLE calificaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE calificaciones FORCE ROW LEVEL SECURITY;
CREATE POLICY calificaciones_lectura_publica ON calificaciones FOR SELECT USING (estado_moderacion = 'APROBADO');
CREATE POLICY calificaciones_tenant_o_autor ON calificaciones FOR ALL
USING (
    app_es_admin_global()
    OR negocio_id = app_negocio_actual_id()
    OR cliente_id IN (SELECT c.id FROM clientes c WHERE c.usuario_id = app_usuario_actual_id())
)
WITH CHECK (
    app_es_admin_global()
    OR negocio_id = app_negocio_actual_id()
    OR cliente_id IN (SELECT c.id FROM clientes c WHERE c.usuario_id = app_usuario_actual_id())
);

ALTER TABLE publicaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE publicaciones FORCE ROW LEVEL SECURITY;
CREATE POLICY publicaciones_lectura_publica ON publicaciones FOR SELECT USING (estado_moderacion = 'APROBADO' AND eliminado_en IS NULL);
CREATE POLICY publicaciones_gestion_tenant ON publicaciones FOR ALL
USING (app_es_admin_global() OR negocio_id = app_negocio_actual_id())
WITH CHECK (app_es_admin_global() OR negocio_id = app_negocio_actual_id());

ALTER TABLE cupones ENABLE ROW LEVEL SECURITY;
ALTER TABLE cupones FORCE ROW LEVEL SECURITY;
CREATE POLICY cupones_aislamiento ON cupones FOR ALL
USING (
    app_es_admin_global()
    OR negocio_id = app_negocio_actual_id()
    OR cliente_id IN (SELECT c.id FROM clientes c WHERE c.usuario_id = app_usuario_actual_id())
)
WITH CHECK (
    app_es_admin_global()
    OR negocio_id = app_negocio_actual_id()
);

-- RLS para tablas de auditoría, notificaciones, fidelidad, roles y módulo social
ALTER TABLE auditoria_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE auditoria_logs FORCE ROW LEVEL SECURITY;
CREATE POLICY auditoria_lectura_tenant ON auditoria_logs FOR SELECT
USING (app_es_admin_global() OR negocio_id = app_negocio_actual_id());

ALTER TABLE notificaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE notificaciones FORCE ROW LEVEL SECURITY;
CREATE POLICY notificaciones_usuario_o_tenant ON notificaciones FOR ALL
USING (
    app_es_admin_global()
    OR usuario_id = app_usuario_actual_id()
    OR negocio_id = app_negocio_actual_id()
)
WITH CHECK (
    app_es_admin_global()
    OR negocio_id = app_negocio_actual_id()
);

ALTER TABLE reglas_fidelidad ENABLE ROW LEVEL SECURITY;
ALTER TABLE reglas_fidelidad FORCE ROW LEVEL SECURITY;
CREATE POLICY reglas_fidelidad_lectura ON reglas_fidelidad FOR SELECT
USING (app_es_admin_global() OR negocio_id IS NULL OR negocio_id = app_negocio_actual_id());
CREATE POLICY reglas_fidelidad_gestion ON reglas_fidelidad FOR ALL
USING (app_es_admin_global() OR negocio_id = app_negocio_actual_id())
WITH CHECK (app_es_admin_global() OR negocio_id = app_negocio_actual_id());

ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles FORCE ROW LEVEL SECURITY;
CREATE POLICY roles_lectura ON roles FOR SELECT
USING (app_es_admin_global() OR es_sistema = true OR negocio_id = app_negocio_actual_id());
CREATE POLICY roles_gestion ON roles FOR ALL
USING (app_es_admin_global() OR (es_sistema = false AND negocio_id = app_negocio_actual_id()))
WITH CHECK (app_es_admin_global() OR (es_sistema = false AND negocio_id = app_negocio_actual_id()));

ALTER TABLE comentarios_publicacion ENABLE ROW LEVEL SECURITY;
ALTER TABLE comentarios_publicacion FORCE ROW LEVEL SECURITY;
CREATE POLICY comentarios_lectura_publica ON comentarios_publicacion FOR SELECT
USING (estado_moderacion = 'APROBADO' AND eliminado_en IS NULL);
CREATE POLICY comentarios_autor ON comentarios_publicacion FOR ALL
USING (app_es_admin_global() OR usuario_id = app_usuario_actual_id())
WITH CHECK (app_es_admin_global() OR usuario_id = app_usuario_actual_id());

ALTER TABLE reacciones_publicacion ENABLE ROW LEVEL SECURITY;
ALTER TABLE reacciones_publicacion FORCE ROW LEVEL SECURITY;
CREATE POLICY reacciones_lectura_publica ON reacciones_publicacion FOR SELECT USING (true);
CREATE POLICY reacciones_autor ON reacciones_publicacion FOR ALL
USING (app_es_admin_global() OR usuario_id = app_usuario_actual_id())
WITH CHECK (app_es_admin_global() OR usuario_id = app_usuario_actual_id());

ALTER TABLE seguidores_establecimiento ENABLE ROW LEVEL SECURITY;
ALTER TABLE seguidores_establecimiento FORCE ROW LEVEL SECURITY;
CREATE POLICY seguidores_aislamiento ON seguidores_establecimiento FOR ALL
USING (
    app_es_admin_global()
    OR cliente_id IN (SELECT c.id FROM clientes c WHERE c.usuario_id = app_usuario_actual_id())
    OR establecimiento_id IN (SELECT e.id FROM establecimientos e WHERE e.negocio_id = app_negocio_actual_id())
)
WITH CHECK (
    app_es_admin_global()
    OR cliente_id IN (SELECT c.id FROM clientes c WHERE c.usuario_id = app_usuario_actual_id())
);

ALTER TABLE eventos_outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE eventos_outbox FORCE ROW LEVEL SECURITY;
CREATE POLICY outbox_lectura_admin ON eventos_outbox FOR SELECT
USING (app_es_admin_global() OR negocio_id = app_negocio_actual_id());

ALTER TABLE claves_idempotencia ENABLE ROW LEVEL SECURITY;
ALTER TABLE claves_idempotencia FORCE ROW LEVEL SECURITY;
CREATE POLICY idempotencia_aislamiento ON claves_idempotencia FOR ALL
USING (app_es_admin_global() OR usuario_id = app_usuario_actual_id() OR negocio_id = app_negocio_actual_id())
WITH CHECK (app_es_admin_global() OR usuario_id = app_usuario_actual_id() OR negocio_id = app_negocio_actual_id());

ALTER TABLE dispositivos_usuario ENABLE ROW LEVEL SECURITY;
ALTER TABLE dispositivos_usuario FORCE ROW LEVEL SECURITY;
CREATE POLICY dispositivos_usuario_aislamiento ON dispositivos_usuario FOR ALL
USING (app_es_admin_global() OR usuario_id = app_usuario_actual_id())
WITH CHECK (app_es_admin_global() OR usuario_id = app_usuario_actual_id());

ALTER TABLE clientes_favoritos ENABLE ROW LEVEL SECURITY;
ALTER TABLE clientes_favoritos FORCE ROW LEVEL SECURITY;
CREATE POLICY clientes_favoritos_aislamiento ON clientes_favoritos FOR ALL
USING (app_es_admin_global() OR cliente_id IN (SELECT c.id FROM clientes c WHERE c.usuario_id = app_usuario_actual_id()))
WITH CHECK (app_es_admin_global() OR cliente_id IN (SELECT c.id FROM clientes c WHERE c.usuario_id = app_usuario_actual_id()));

COMMIT;
