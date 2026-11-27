-- ============================================================================
-- DATOS INICIALES DE REFERENCIA (CATÁLOGOS BASE OBLIGATORIOS DE PRODUCCIÓN)
-- ============================================================================
-- Contiene únicamente datos maestros necesarios para operar en producción:
--   1. Geografía completa de Bolivia (9 departamentos + ciudades clave) y países vecinos
--   2. SuperAdmin inicial de plataforma
--   3. Roles de sistema (DUENO, ADMIN, ENCARGADO_SUCURSAL, CAJERO, EMPLEADO, CONTADOR)
--   4. Catálogo completo de permisos granulares alineados a /api/v1/
--   5. Matriz rol_permisos por principio de menor privilegio
--   6. Planes de suscripción SaaS (en BOB)
--   7. Regla de fidelidad global (15 cortes = 100% gratis)
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. PAÍSES HABILITADOS
-- ----------------------------------------------------------------------------
INSERT INTO paises (id, codigo_iso, nombre, codigo_telefono, moneda_defecto) VALUES
('11111111-1111-1111-1111-111111111110', 'BO', 'Bolivia',  '+591', 'BOB'),
('11111111-1111-1111-1111-111111111111', 'PE', 'Perú',     '+51',  'PEN'),
('11111111-1111-1111-1111-111111111112', 'CO', 'Colombia', '+57',  'COP'),
('11111111-1111-1111-1111-111111111113', 'CL', 'Chile',    '+56',  'CLP')
ON CONFLICT DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. DEPARTAMENTOS (9 DEPARTAMENTOS DE BOLIVIA + REFERENCIAS REGIONALES)
-- ----------------------------------------------------------------------------
INSERT INTO departamentos (id, pais_id, nombre, codigo) VALUES
-- Bolivia (9 Departamentos)
('22222222-2222-2222-2222-222222222220', '11111111-1111-1111-1111-111111111110', 'La Paz',     'LPZ'),
('22222222-2222-2222-2222-222222222221', '11111111-1111-1111-1111-111111111110', 'Santa Cruz', 'SCZ'),
('22222222-2222-2222-2222-222222222227', '11111111-1111-1111-1111-111111111110', 'Cochabamba', 'CBB'),
('22222222-2222-2222-2222-222222222228', '11111111-1111-1111-1111-111111111110', 'Chuquisaca', 'CHQ'),
('22222222-2222-2222-2222-222222222229', '11111111-1111-1111-1111-111111111110', 'Oruro',      'ORU'),
('22222222-2222-2222-2222-222222222230', '11111111-1111-1111-1111-111111111110', 'Potosí',     'PTS'),
('22222222-2222-2222-2222-222222222231', '11111111-1111-1111-1111-111111111110', 'Tarija',     'TJA'),
('22222222-2222-2222-2222-222222222232', '11111111-1111-1111-1111-111111111110', 'Beni',       'BEN'),
('22222222-2222-2222-2222-222222222233', '11111111-1111-1111-1111-111111111110', 'Pando',      'PND'),
-- Países vecinos (soporte regional)
('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'Lima',        'LIM'),
('22222222-2222-2222-2222-222222222223', '11111111-1111-1111-1111-111111111111', 'Arequipa',    'ARE'),
('22222222-2222-2222-2222-222222222224', '11111111-1111-1111-1111-111111111111', 'Cusco',       'CUS'),
('22222222-2222-2222-2222-222222222225', '11111111-1111-1111-1111-111111111112', 'Bogotá D.C.', 'BOG'),
('22222222-2222-2222-2222-222222222226', '11111111-1111-1111-1111-111111111113', 'Santiago',    'RM')
ON CONFLICT DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3. CIUDADES Y ZONAS PRINCIPALES
-- ----------------------------------------------------------------------------
INSERT INTO ciudades (id, departamento_id, nombre) VALUES
-- La Paz
('33333333-3333-3333-3333-333333333320', '22222222-2222-2222-2222-222222222220', 'La Paz Centro'),
('33333333-3333-3333-3333-333333333321', '22222222-2222-2222-2222-222222222220', 'Calacoto / Zona Sur'),
('33333333-3333-3333-3333-333333333340', '22222222-2222-2222-2222-222222222220', 'El Alto'),
-- Santa Cruz
('33333333-3333-3333-3333-333333333322', '22222222-2222-2222-2222-222222222221', 'Santa Cruz de la Sierra'),
('33333333-3333-3333-3333-333333333323', '22222222-2222-2222-2222-222222222221', 'Equipetrol'),
('33333333-3333-3333-3333-333333333341', '22222222-2222-2222-2222-222222222221', 'Montero'),
('33333333-3333-3333-3333-333333333342', '22222222-2222-2222-2222-222222222221', 'Warnes'),
-- Cochabamba
('33333333-3333-3333-3333-333333333324', '22222222-2222-2222-2222-222222222227', 'Cochabamba'),
('33333333-3333-3333-3333-333333333343', '22222222-2222-2222-2222-222222222227', 'Quillacollo'),
('33333333-3333-3333-3333-333333333344', '22222222-2222-2222-2222-222222222227', 'Sacaba'),
-- Resto de Bolivia
('33333333-3333-3333-3333-333333333345', '22222222-2222-2222-2222-222222222228', 'Sucre'),
('33333333-3333-3333-3333-333333333346', '22222222-2222-2222-2222-222222222229', 'Oruro'),
('33333333-3333-3333-3333-333333333347', '22222222-2222-2222-2222-222222222230', 'Potosí'),
('33333333-3333-3333-3333-333333333348', '22222222-2222-2222-2222-222222222231', 'Tarija'),
('33333333-3333-3333-3333-333333333349', '22222222-2222-2222-2222-222222222231', 'Yacuiba'),
('33333333-3333-3333-3333-333333333350', '22222222-2222-2222-2222-222222222232', 'Trinidad'),
('33333333-3333-3333-3333-333333333351', '22222222-2222-2222-2222-222222222232', 'Riberalta'),
('33333333-3333-3333-3333-333333333352', '22222222-2222-2222-2222-222222222233', 'Cobija'),
-- Ciudades regionales
('33333333-3333-3333-3333-333333333331', '22222222-2222-2222-2222-222222222222', 'Miraflores'),
('33333333-3333-3333-3333-333333333332', '22222222-2222-2222-2222-222222222222', 'San Isidro'),
('33333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', 'Santiago de Surco'),
('33333333-3333-3333-3333-333333333334', '22222222-2222-2222-2222-222222222223', 'Yanahuara'),
('33333333-3333-3333-3333-333333333335', '22222222-2222-2222-2222-222222222224', 'Wanchaq'),
('33333333-3333-3333-3333-333333333336', '22222222-2222-2222-2222-222222222225', 'Chapinero'),
('33333333-3333-3333-3333-333333333337', '22222222-2222-2222-2222-222222222226', 'Providencia')
ON CONFLICT DO NOTHING;

-- ----------------------------------------------------------------------------
-- 4. SUPERADMIN BOOTSTRAP DE PLATAFORMA
--    (Contraseña inicial placeholder: cambiar obligatoriamente en primer login)
-- ----------------------------------------------------------------------------
INSERT INTO usuarios (id, correo, telefono, clave_hash, nombre_completo, es_admin_global, esta_activo)
VALUES (
    '00000000-0000-0000-0000-000000000001',
    'superadmin@peluquerias.bo',
    '+59170000001',
    '$2b$12$BOOTSTRAP.REEMPLAZAR.EN.PRODUCCION.HASH.BCRYPT.0000000',
    'Super Administrador Plataforma',
    true,
    true
)
ON CONFLICT DO NOTHING;

-- ----------------------------------------------------------------------------
-- 5. ROLES DE SISTEMA (PLANTILLA GLOBAL PARA TODOS LOS TENANTS)
-- ----------------------------------------------------------------------------
INSERT INTO roles (id, negocio_id, codigo, nombre, descripcion, es_sistema) VALUES
('44444444-4444-4444-4444-444444444441', NULL, 'DUENO',              'Dueño del Negocio',     'Control total del negocio, sucursales, finanzas y suscripción SaaS', true),
('44444444-4444-4444-4444-444444444442', NULL, 'ADMIN',              'Administrador',         'Gestión operativa de establecimientos, empleados, productos y servicios', true),
('44444444-4444-4444-4444-444444444443', NULL, 'ENCARGADO_SUCURSAL', 'Encargado de Sucursal', 'Supervisión de colas, citas, inventario, horarios y caja en su sucursal', true),
('44444444-4444-4444-4444-444444444444', NULL, 'EMPLEADO',           'Empleado / Barbero',    'Atención de turnos propios, pausa laboral, citas y publicaciones sociales', true),
('44444444-4444-4444-4444-444444444445', NULL, 'CAJERO',             'Cajero / Recepcionista','Apertura/cierre de caja, cobros POS, check-in de citas y creación de turnos', true),
('44444444-4444-4444-4444-444444444446', NULL, 'CONTADOR',           'Contador / Auditor',    'Lectura de ventas, compras, gastos, comisiones, liquidaciones y auditoría', true)
ON CONFLICT DO NOTHING;

-- ----------------------------------------------------------------------------
-- 6. CATÁLOGO COMPLETO DE PERMISOS GRANULARES (ALINEADO A /api/v1/)
-- ----------------------------------------------------------------------------
INSERT INTO permisos (id, codigo, modulo, descripcion) VALUES
-- Negocio y Sucursales (Módulo 3)
('77777777-0001-0000-0000-000000000001', 'negocio.ver',                  'negocio',         'Ver datos institucionales y configuración del negocio'),
('77777777-0001-0000-0000-000000000002', 'negocio.gestionar',            'negocio',         'Modificar datos fiscales, logo y configuración del negocio'),
('77777777-0001-0000-0000-000000000003', 'establecimiento.ver',          'establecimiento', 'Listar sucursales del negocio'),
('77777777-0001-0000-0000-000000000004', 'establecimiento.gestionar',    'establecimiento', 'Crear y editar sucursales, coordenadas GPS y galería de fotos'),
('77777777-0001-0000-0000-000000000005', 'establecimiento.eliminar',     'establecimiento', 'Desactivar o eliminar lógicamente sucursales'),

-- Miembros y RBAC (Módulo 17)
('77777777-0002-0000-0000-000000000001', 'miembro.ver',                  'rbac',            'Listar miembros y roles asignados en el negocio'),
('77777777-0002-0000-0000-000000000002', 'miembro.gestionar',            'rbac',            'Invitar, asignar rol o suspender miembros del negocio'),
('77777777-0002-0000-0000-000000000003', 'rol.ver',                      'rbac',            'Consultar catálogo de roles y permisos'),
('77777777-0002-0000-0000-000000000004', 'rol.gestionar',                'rbac',            'Crear y editar roles personalizados del negocio'),

-- Empleados, Horarios, Ausencias y Feriados (Módulo 8)
('77777777-0003-0000-0000-000000000001', 'empleado.ver',                 'empleado',        'Ver plantilla de barberos/estilistas y sucursales asignadas'),
('77777777-0003-0000-0000-000000000002', 'empleado.gestionar',           'empleado',        'Crear, editar empleados y asignarlos a sucursales'),
('77777777-0003-0000-0000-000000000003', 'horario.gestionar',            'empleado',        'Configurar bloques de horario laboral y descansos semanales'),
('77777777-0003-0000-0000-000000000004', 'ausencia.ver',                 'empleado',        'Ver vacaciones, permisos y licencias médicas'),
('77777777-0003-0000-0000-000000000005', 'ausencia.gestionar',           'empleado',        'Registrar y anular ausencias de empleados'),
('77777777-0003-0000-0000-000000000006', 'feriado.gestionar',            'empleado',        'Configurar feriados y cierres especiales por sucursal'),
('77777777-0003-0000-0000-000000000007', 'cola.disponibilidad_propia',   'empleado',        'Activar/pausar su propia disponibilidad en cola en tiempo real'),

-- Servicios y Overrides de Precios (Módulo 7)
('77777777-0004-0000-0000-000000000001', 'servicio.ver',                 'servicio',        'Consultar categorías y catálogo maestro de servicios'),
('77777777-0004-0000-0000-000000000002', 'servicio.gestionar',           'servicio',        'Crear, editar y eliminar categorías y servicios maestros'),
('77777777-0004-0000-0000-000000000003', 'servicio.override_sucursal',   'servicio',        'Definir precios y duraciones personalizadas por sucursal'),
('77777777-0004-0000-0000-000000000004', 'servicio.override_empleado',   'servicio',        'Definir precios y duraciones personalizadas por barbero'),

-- Colas en Tiempo Real y Citas (Módulos 5 y 6)
('77777777-0005-0000-0000-000000000001', 'cola.ver',                     'cola',            'Visualizar colas activas e historial de estados de tickets'),
('77777777-0005-0000-0000-000000000002', 'cola.crear_presencial',        'cola',            'Generar tickets presenciales para clientes o invitados'),
('77777777-0005-0000-0000-000000000003', 'cola.operar',                  'cola',            'Llamar, iniciar, pausar, reanudar, completar y marcar no asistió'),
('77777777-0005-0000-0000-000000000004', 'cola.transferir',              'cola',            'Transferir tickets entre barberos'),
('77777777-0005-0000-0000-000000000005', 'cita.ver',                     'cita',            'Consultar agenda de citas programadas'),
('77777777-0005-0000-0000-000000000006', 'cita.gestionar',               'cita',            'Crear, reprogramar y cancelar citas de clientes'),
('77777777-0005-0000-0000-000000000007', 'cita.checkin',                 'cita',            'Hacer check-in de citas en recepción y pasarlas a cola'),

-- Clientes (Módulo 4)
('77777777-0006-0000-0000-000000000001', 'cliente.ver',                  'cliente',         'Buscar clientes y ver historial de atenciones en el negocio'),

-- Productos, Inventario, Proveedores y Compras (Módulo 9)
('77777777-0007-0000-0000-000000000001', 'producto.ver',                 'producto',        'Ver categorías y catálogo de productos'),
('77777777-0007-0000-0000-000000000002', 'producto.gestionar',           'producto',        'Crear, editar y eliminar categorías y productos'),
('77777777-0007-0000-0000-000000000003', 'inventario.ver',               'inventario',      'Consultar stock actual por sucursal y movimientos de kárdex'),
('77777777-0007-0000-0000-000000000004', 'inventario.ajustar',           'inventario',      'Realizar ajustes manuales de inventario por merma o conteo'),
('77777777-0007-0000-0000-000000000005', 'proveedor.gestionar',          'inventario',      'Crear y editar directorio de proveedores'),
('77777777-0007-0000-0000-000000000006', 'compra.ver',                   'inventario',      'Consultar facturas de compras de stock'),
('77777777-0007-0000-0000-000000000007', 'compra.registrar',             'inventario',      'Registrar compras a proveedores que incrementan stock'),

-- POS, Caja, Pagos y Gastos (Módulo 10)
('77777777-0008-0000-0000-000000000001', 'caja.abrir_cerrar',            'caja',            'Abrir y cerrar turnos de caja propios'),
('77777777-0008-0000-0000-000000000002', 'caja.ver_historial',           'caja',            'Auditar historial de arqueos y diferencias de caja'),
('77777777-0008-0000-0000-000000000003', 'venta.ver',                    'caja',            'Consultar órdenes de venta y detalle de cobros'),
('77777777-0008-0000-0000-000000000004', 'venta.crear',                  'caja',            'Crear órdenes de venta POS de servicios y productos'),
('77777777-0008-0000-0000-000000000005', 'venta.anular',                 'caja',            'Anular órdenes de venta y revertir stock'),
('77777777-0008-0000-0000-000000000006', 'pago.registrar',               'caja',            'Registrar pagos mixtos (Efectivo, QR Simple, Tigo Money, Tarjeta)'),
('77777777-0008-0000-0000-000000000007', 'gasto.ver',                    'caja',            'Consultar reporte de gastos operativos del local'),
('77777777-0008-0000-0000-000000000008', 'gasto.registrar',              'caja',            'Registrar egresos de caja y adelantos'),
('77777777-0008-0000-0000-000000000009', 'gasto.eliminar',               'caja',            'Eliminar o anular registros de gastos'),

-- Comisiones y Liquidaciones (Módulo 11)
('77777777-0009-0000-0000-000000000001', 'comision.ver_propia',          'comision',        'Consultar sus propias comisiones y liquidaciones'),
('77777777-0009-0000-0000-000000000002', 'comision.ver_todas',           'comision',        'Consultar comisiones de todo el personal del negocio'),
('77777777-0009-0000-0000-000000000003', 'comision.configurar',          'comision',        'Configurar porcentajes de comisión por empleado'),
('77777777-0009-0000-0000-000000000004', 'liquidacion.generar',          'comision',        'Generar liquidaciones y marcar comisiones como pagadas'),

-- Fidelidad y Cupones (Módulo 12)
('77777777-0010-0000-0000-000000000001', 'fidelidad.gestionar',          'fidelidad',       'Crear y editar reglas de fidelidad propias del negocio'),
('77777777-0010-0000-0000-000000000002', 'cupon.validar',                'fidelidad',       'Validar cupones de clientes en punto de venta'),

-- Social y Notificaciones (Módulos 13 y 14)
('77777777-0011-0000-0000-000000000001', 'social.publicar',              'social',          'Subir y publicar reels/fotos en la galería social'),
('77777777-0011-0000-0000-000000000002', 'social.moderar',               'social',          'Eliminar publicaciones o comentarios dentro del negocio'),
('77777777-0011-0000-0000-000000000003', 'notificacion.difusion',        'notificacion',    'Enviar notificaciones promocionales a seguidores del local'),

-- Suscripciones SaaS, Analítica y Auditoría (Módulos 15, 16 y 19)
('77777777-0012-0000-0000-000000000001', 'saas.gestionar',               'saas',            'Contratar, renovar o cancelar la suscripción SaaS y ver pagos'),
('77777777-0012-0000-0000-000000000002', 'analitica.ver_dashboard',      'analitica',       'Ver dashboard operativo, horas pico y rendimiento de barberos'),
('77777777-0012-0000-0000-000000000003', 'analitica.ver_financiera',     'analitica',       'Ver márgenes brutos, ganancias netas y rentabilidad por servicio'),
('77777777-0012-0000-0000-000000000004', 'auditoria.ver',                'auditoria',       'Consultar logs forenses de auditoría del negocio')
ON CONFLICT DO NOTHING;

-- ----------------------------------------------------------------------------
-- 7. MATRIZ DE ASIGNACIÓN ROL -> PERMISOS (MENOR PRIVILEGIO)
-- ----------------------------------------------------------------------------

-- 7.1 DUENO: Todos los permisos del sistema
INSERT INTO rol_permisos (rol_id, permiso_id)
SELECT '44444444-4444-4444-4444-444444444441', id FROM permisos
ON CONFLICT DO NOTHING;

-- 7.2 ADMIN: Todos los permisos operativos excepto eliminar negocio/sucursal y gestionar suscripción SaaS
INSERT INTO rol_permisos (rol_id, permiso_id)
SELECT '44444444-4444-4444-4444-444444444442', id
FROM permisos
WHERE codigo NOT IN ('negocio.gestionar', 'establecimiento.eliminar', 'saas.gestionar')
ON CONFLICT DO NOTHING;

-- 7.3 ENCARGADO_SUCURSAL: Operación completa de su sucursal, colas, citas, inventario y caja
INSERT INTO rol_permisos (rol_id, permiso_id)
SELECT '44444444-4444-4444-4444-444444444443', id
FROM permisos
WHERE codigo IN (
    'negocio.ver', 'establecimiento.ver',
    'empleado.ver', 'horario.gestionar', 'ausencia.ver', 'ausencia.gestionar', 'feriado.gestionar',
    'servicio.ver', 'servicio.override_sucursal', 'servicio.override_empleado',
    'cola.ver', 'cola.crear_presencial', 'cola.operar', 'cola.transferir',
    'cita.ver', 'cita.gestionar', 'cita.checkin',
    'cliente.ver',
    'producto.ver', 'inventario.ver', 'inventario.ajustar', 'compra.ver', 'compra.registrar',
    'caja.abrir_cerrar', 'caja.ver_historial', 'venta.ver', 'venta.crear', 'pago.registrar',
    'gasto.ver', 'gasto.registrar',
    'comision.ver_todas', 'cupon.validar',
    'social.publicar', 'social.moderar', 'analitica.ver_dashboard'
)
ON CONFLICT DO NOTHING;

-- 7.4 EMPLEADO (Barbero/Estilista): Su cola, su disponibilidad, citas, sus comisiones y publicaciones
INSERT INTO rol_permisos (rol_id, permiso_id)
SELECT '44444444-4444-4444-4444-444444444444', id
FROM permisos
WHERE codigo IN (
    'establecimiento.ver', 'servicio.ver', 'producto.ver',
    'cola.ver', 'cola.operar', 'cola.disponibilidad_propia',
    'cita.ver', 'ausencia.ver',
    'comision.ver_propia', 'social.publicar'
)
ON CONFLICT DO NOTHING;

-- 7.5 CAJERO (Recepcionista / POS): Caja, ventas, cobros, cupones, check-in y colas presenciales
INSERT INTO rol_permisos (rol_id, permiso_id)
SELECT '44444444-4444-4444-4444-444444444445', id
FROM permisos
WHERE codigo IN (
    'establecimiento.ver', 'empleado.ver', 'servicio.ver', 'producto.ver', 'inventario.ver',
    'cliente.ver',
    'cola.ver', 'cola.crear_presencial', 'cola.operar', 'cola.transferir',
    'cita.ver', 'cita.gestionar', 'cita.checkin',
    'caja.abrir_cerrar', 'venta.ver', 'venta.crear', 'pago.registrar',
    'gasto.registrar', 'cupon.validar'
)
ON CONFLICT DO NOTHING;

-- 7.6 CONTADOR (Auditoría y Finanzas): Solo lectura financiera, gastos, compras, comisiones y auditoría
INSERT INTO rol_permisos (rol_id, permiso_id)
SELECT '44444444-4444-4444-4444-444444444446', id
FROM permisos
WHERE codigo IN (
    'negocio.ver', 'establecimiento.ver', 'empleado.ver',
    'producto.ver', 'inventario.ver', 'compra.ver',
    'caja.ver_historial', 'venta.ver', 'gasto.ver',
    'comision.ver_todas', 'liquidacion.generar',
    'analitica.ver_dashboard', 'analitica.ver_financiera', 'auditoria.ver'
)
ON CONFLICT DO NOTHING;

-- ----------------------------------------------------------------------------
-- 8. PLANES DE SUSCRIPCIÓN SAAS (MONEDA BOLIVIANOS - BOB)
-- ----------------------------------------------------------------------------
INSERT INTO planes_suscripcion (id, codigo, nombre, descripcion, precio_mensual, precio_anual, moneda, max_establecimientos, max_empleados, max_productos, max_publicaciones_mes, max_almacenamiento_mb, funcionalidades) VALUES
('55555555-5555-5555-5555-555555555551', 'GRATUITO',    'Plan Gratuito',    'Plan inicial para barberías unipersonales',        0.00,    0.00,    'BOB', 1,   2,   10,    5,    256,    '{"asignacion_automatica": false, "notificaciones_sms": false}'::jsonb),
('55555555-5555-5555-5555-555555555552', 'BASICO',      'Plan Básico',      'Para peluquerías en crecimiento',                 199.00,  1990.00, 'BOB', 2,   10,  100,   30,   2048,   '{"asignacion_automatica": true,  "notificaciones_sms": false}'::jsonb),
('55555555-5555-5555-5555-555555555553', 'PROFESIONAL', 'Plan Profesional', 'Multi-sucursal, POS, comisiones y analítica',     499.00,  4990.00, 'BOB', 10,  50,  1000,  200,  10240,  '{"asignacion_automatica": true,  "notificaciones_sms": true, "ia_tiempo_espera": true}'::jsonb),
('55555555-5555-5555-5555-555555555554', 'EMPRESARIAL', 'Plan Empresarial', 'Cadenas y franquicias nacionales de alta escala', 1299.00, 12990.00,'BOB', 100, 500, 10000, 2000, 102400, '{"asignacion_automatica": true,  "notificaciones_sms": true, "ia_tiempo_espera": true, "soporte_dedicado": true}'::jsonb)
ON CONFLICT DO NOTHING;

-- ----------------------------------------------------------------------------
-- 9. REGLA GLOBAL DE FIDELIDAD (SUPERADMIN: 15 CORTES = GRATIS)
-- ----------------------------------------------------------------------------
INSERT INTO reglas_fidelidad (id, negocio_id, nombre, descripcion, servicios_requeridos, porcentaje_descuento, financiado_por, dias_vigencia, aplica_cualquier_estab) VALUES
('66666666-6666-6666-6666-666666666661', NULL, 'Fidelidad Global 15 Cortes', 'Al completar 15 atenciones en la plataforma, el cliente recibe un cupón 100% gratis redimible en cualquier establecimiento.', 15, 100.00, 'PLATAFORMA_SAAS', 60, true)
ON CONFLICT (id) DO NOTHING;

COMMIT;
