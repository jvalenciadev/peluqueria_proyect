-- ============================================================================
-- DATOS INICIALES DE REFERENCIA (CATÁLOGOS BASE DEL SISTEMA)
-- ============================================================================

BEGIN;

INSERT INTO paises (id, codigo_iso, nombre, codigo_telefono, moneda_defecto) VALUES
('11111111-1111-1111-1111-111111111110', 'BO', 'Bolivia', '+591', 'BOB'),
('11111111-1111-1111-1111-111111111111', 'PE', 'Perú', '+51', 'PEN'),
('11111111-1111-1111-1111-111111111112', 'CO', 'Colombia', '+57', 'COP'),
('11111111-1111-1111-1111-111111111113', 'CL', 'Chile', '+56', 'CLP');

INSERT INTO departamentos (id, pais_id, nombre, codigo) VALUES
('22222222-2222-2222-2222-222222222220', '11111111-1111-1111-1111-111111111110', 'La Paz', 'LPZ'),
('22222222-2222-2222-2222-222222222221', '11111111-1111-1111-1111-111111111110', 'Santa Cruz', 'SCZ'),
('22222222-2222-2222-2222-222222222227', '11111111-1111-1111-1111-111111111110', 'Cochabamba', 'CBB'),
('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'Lima', 'LIM'),
('22222222-2222-2222-2222-222222222223', '11111111-1111-1111-1111-111111111111', 'Arequipa', 'ARE'),
('22222222-2222-2222-2222-222222222224', '11111111-1111-1111-1111-111111111111', 'Cusco', 'CUS'),
('22222222-2222-2222-2222-222222222225', '11111111-1111-1111-1111-111111111112', 'Bogotá D.C.', 'BOG'),
('22222222-2222-2222-2222-222222222226', '11111111-1111-1111-1111-111111111113', 'Santiago', 'RM');

INSERT INTO ciudades (id, departamento_id, nombre) VALUES
('33333333-3333-3333-3333-333333333320', '22222222-2222-2222-2222-222222222220', 'La Paz Centro'),
('33333333-3333-3333-3333-333333333321', '22222222-2222-2222-2222-222222222220', 'Calacoto / Zona Sur'),
('33333333-3333-3333-3333-333333333322', '22222222-2222-2222-2222-222222222221', 'Santa Cruz de la Sierra'),
('33333333-3333-3333-3333-333333333323', '22222222-2222-2222-2222-222222222221', 'Equipetrol'),
('33333333-3333-3333-3333-333333333324', '22222222-2222-2222-2222-222222222227', 'Cochabamba'),
('33333333-3333-3333-3333-333333333331', '22222222-2222-2222-2222-222222222222', 'Miraflores'),
('33333333-3333-3333-3333-333333333332', '22222222-2222-2222-2222-222222222222', 'San Isidro'),
('33333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', 'Santiago de Surco'),
('33333333-3333-3333-3333-333333333334', '22222222-2222-2222-2222-222222222223', 'Yanahuara'),
('33333333-3333-3333-3333-333333333335', '22222222-2222-2222-2222-222222222224', 'Wanchaq'),
('33333333-3333-3333-3333-333333333336', '22222222-2222-2222-2222-222222222225', 'Chapinero'),
('33333333-3333-3333-3333-333333333337', '22222222-2222-2222-2222-222222222226', 'Providencia');

INSERT INTO roles (id, negocio_id, codigo, nombre, descripcion, es_sistema) VALUES
('44444444-4444-4444-4444-444444444441', NULL, 'DUENO', 'Dueño del Negocio', 'Acceso total al negocio y facturación SaaS', true),
('44444444-4444-4444-4444-444444444442', NULL, 'ADMIN', 'Administrador', 'Gestión de establecimientos, empleados, productos y servicios', true),
('44444444-4444-4444-4444-444444444443', NULL, 'ENCARGADO_SUCURSAL', 'Encargado de Sucursal', 'Operación de colas, caja y horarios de un establecimiento', true),
('44444444-4444-4444-4444-444444444444', NULL, 'EMPLEADO', 'Empleado', 'Atención de turnos propios', true);

INSERT INTO permisos (codigo, modulo, descripcion) VALUES
('negocio.gestionar', 'negocio', 'Administrar configuración del negocio'),
('establecimiento.gestionar', 'establecimiento', 'Crear y editar establecimientos'),
('empleado.gestionar', 'empleado', 'Gestionar empleados y horarios'),
('servicio.gestionar', 'servicio', 'Gestionar catálogo de servicios y tarifas'),
('producto.gestionar', 'producto', 'Gestionar catálogo de productos e inventario'),
('caja.operar', 'caja', 'Registrar ventas, pagos y cierres de caja'),
('cola.operar', 'cola', 'Llamar, iniciar, pausar, transferir y completar tickets'),
('social.publicar', 'social', 'Publicar videos e imágenes en la galería'),
('analitica.ver', 'analitica', 'Ver reportes de ganancias y métricas');

-- Asignar todos los permisos al rol DUENO
INSERT INTO rol_permisos (rol_id, permiso_id)
SELECT '44444444-4444-4444-4444-444444444441', id FROM permisos;

INSERT INTO planes_suscripcion (id, codigo, nombre, descripcion, precio_mensual, precio_anual, moneda, max_establecimientos, max_empleados, max_productos, max_publicaciones_mes, max_almacenamiento_mb, funcionalidades) VALUES
('55555555-5555-5555-5555-555555555551', 'GRATUITO', 'Plan Gratuito', 'Plan inicial para barberías unipersonales', 0.00, 0.00, 'USD', 1, 2, 10, 5, 256, '{"asignacion_automatica": false, "notificaciones_sms": false}'::jsonb),
('55555555-5555-5555-5555-555555555552', 'BASICO', 'Plan Básico', 'Para peluquerías en crecimiento', 29.00, 290.00, 'USD', 2, 10, 100, 30, 2048, '{"asignacion_automatica": true, "notificaciones_sms": false}'::jsonb),
('55555555-5555-5555-5555-555555555553', 'PROFESIONAL', 'Plan Profesional', 'Multi-sucursal, POS y analítica avanzada', 79.00, 790.00, 'USD', 10, 50, 1000, 200, 10240, '{"asignacion_automatica": true, "notificaciones_sms": true, "ia_tiempo_espera": true}'::jsonb),
('55555555-5555-5555-5555-555555555554', 'EMPRESARIAL', 'Plan Empresarial', 'Cadenas y franquicias sin límites operativos', 199.00, 1990.00, 'USD', 100, 500, 10000, 2000, 102400, '{"asignacion_automatica": true, "notificaciones_sms": true, "ia_tiempo_espera": true, "soporte_dedicado": true}'::jsonb);

INSERT INTO reglas_fidelidad (id, negocio_id, nombre, descripcion, servicios_requeridos, porcentaje_descuento, financiado_por, dias_vigencia, aplica_cualquier_estab) VALUES
('66666666-6666-6666-6666-666666666661', NULL, 'Fidelidad Global 15 Cortes', 'Al completar 15 atenciones en la plataforma, el cliente recibe un cupón 100% gratis redimible en cualquier establecimiento.', 15, 100.00, 'PLATAFORMA_SAAS', 60, true);

COMMIT;
