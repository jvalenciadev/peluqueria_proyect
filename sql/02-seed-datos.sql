-- ============================================================================
-- 02-seed-datos.sql
-- Usuarios reales con hashes bcrypt válidos para pruebas en Postman + backend
-- ============================================================================
-- Credenciales de prueba:
--   Superadmin : superadmin@peluquerias.bo / SuperAdmin2024!
--   Dueño 1..5 : dueno1@negocio.pe         / Dueno2024!
--   Cajero 1   : cajero1@negocio.pe        / Dueno2024!
--   Barbero 1  : barbero1@negocio.pe       / Dueno2024!
--   Cliente 1..5: cliente1@correo.pe       / Cliente2024!
-- ============================================================================

BEGIN;

-- 1. Actualizar hash real del Superadmin
UPDATE usuarios
SET clave_hash = '$2b$10$XdZkvNPVTriFoConSTfU3.7F5wBuxwB/ROOo4.8ZMjujA67N.BhXO',
    esta_activo = true
WHERE correo = 'superadmin@peluquerias.bo';

-- 2. Actualizar hashes reales de los Dueños (dueno1..dueno5@negocio.pe)
UPDATE usuarios
SET clave_hash = '$2b$10$TpuLkaaPjOXsuI.syrLC6u9HJJSQGXIvHJSo2THFHPCu969ffWfl2',
    esta_activo = true
WHERE correo IN (
    'dueno1@negocio.pe',
    'dueno2@negocio.pe',
    'dueno3@negocio.pe',
    'dueno4@negocio.pe',
    'dueno5@negocio.pe'
);

-- 3. Actualizar hashes reales de los primeros 5 Clientes (cliente1..cliente5@correo.pe)
UPDATE usuarios
SET clave_hash = '$2b$10$fAFXQZe972YS6Js3dsABPeKtawv7/z0DFtTqQG9whGV8xgW371k1a',
    esta_activo = true
WHERE correo IN (
    'cliente1@correo.pe',
    'cliente2@correo.pe',
    'cliente3@correo.pe',
    'cliente4@correo.pe',
    'cliente5@correo.pe'
);

-- 4. Crear Cajero y Barbero dedicados para Negocio 1 (Barbería Royal Cut)
INSERT INTO usuarios (id, correo, clave_hash, nombre_completo, telefono, es_admin_global, esta_activo)
VALUES
    ('c0000000-0000-0000-0000-000000000001', 'cajero1@negocio.pe',  '$2b$10$TpuLkaaPjOXsuI.syrLC6u9HJJSQGXIvHJSo2THFHPCu969ffWfl2', 'Carlos Cajero Royal',  '+59171110001', false, true),
    ('c0000000-0000-0000-0000-000000000002', 'barbero1@negocio.pe', '$2b$10$TpuLkaaPjOXsuI.syrLC6u9HJJSQGXIvHJSo2THFHPCu969ffWfl2', 'Mateo Barbero Royal',  '+59171110002', false, true)
ON CONFLICT (id) DO UPDATE
SET clave_hash = EXCLUDED.clave_hash,
    esta_activo = true;

-- 5. Asignar roles en miembros_negocio para Negocio 1 (a0000000-0000-0000-0000-000000000001)
INSERT INTO miembros_negocio (negocio_id, usuario_id, rol_id, establecimiento_id, esta_activo)
SELECT
    'a0000000-0000-0000-0000-000000000001'::uuid,
    'c0000000-0000-0000-0000-000000000001'::uuid,
    '44444444-4444-4444-4444-444444444445'::uuid, -- CAJERO
    'b0000000-0000-0000-0000-000000000001'::uuid,
    true
WHERE EXISTS (SELECT 1 FROM negocios WHERE id = 'a0000000-0000-0000-0000-000000000001')
  AND NOT EXISTS (
      SELECT 1 FROM miembros_negocio
      WHERE negocio_id = 'a0000000-0000-0000-0000-000000000001'
        AND usuario_id = 'c0000000-0000-0000-0000-000000000001'
  );

INSERT INTO miembros_negocio (negocio_id, usuario_id, rol_id, establecimiento_id, esta_activo)
SELECT
    'a0000000-0000-0000-0000-000000000001'::uuid,
    'c0000000-0000-0000-0000-000000000002'::uuid,
    '44444444-4444-4444-4444-444444444444'::uuid, -- EMPLEADO
    'b0000000-0000-0000-0000-000000000001'::uuid,
    true
WHERE EXISTS (SELECT 1 FROM negocios WHERE id = 'a0000000-0000-0000-0000-000000000001')
  AND NOT EXISTS (
      SELECT 1 FROM miembros_negocio
      WHERE negocio_id = 'a0000000-0000-0000-0000-000000000001'
        AND usuario_id = 'c0000000-0000-0000-0000-000000000002'
  );

-- 6. Perfil de empleado + sucursal + horarios (Lun-Sab 08:00-21:00) para barbero1@negocio.pe
INSERT INTO empleados (
    id, negocio_id, usuario_id, nombres, apellidos, nombre_publico,
    especialidad, estado_laboral, fecha_contratacion, disponible_para_cola
)
VALUES (
    'e0000000-0000-0000-0000-000000000002',
    'a0000000-0000-0000-0000-000000000001',
    'c0000000-0000-0000-0000-000000000002',
    'Mateo',
    'Barbero Royal',
    'Mateo (Barbero 1)',
    'Degradados y Barba',
    'ACTIVO',
    CURRENT_DATE,
    true
)
ON CONFLICT (id) DO UPDATE
SET disponible_para_cola = true,
    estado_laboral = 'ACTIVO';

INSERT INTO empleado_establecimientos (negocio_id, empleado_id, establecimiento_id, esta_activo)
VALUES (
    'a0000000-0000-0000-0000-000000000001',
    'e0000000-0000-0000-0000-000000000002',
    'b0000000-0000-0000-0000-000000000001',
    true
)
ON CONFLICT (empleado_id, establecimiento_id) DO UPDATE
SET esta_activo = true;

INSERT INTO horarios_empleado (negocio_id, empleado_id, establecimiento_id, dia_semana, hora_inicio, hora_fin, es_descanso, esta_activo)
SELECT
    'a0000000-0000-0000-0000-000000000001'::uuid,
    'e0000000-0000-0000-0000-000000000002'::uuid,
    'b0000000-0000-0000-0000-000000000001'::uuid,
    d,
    '08:00'::time,
    '21:00'::time,
    false,
    true
FROM generate_series(1, 6) AS d
WHERE NOT EXISTS (
    SELECT 1 FROM horarios_empleado
    WHERE empleado_id = 'e0000000-0000-0000-0000-000000000002'::uuid
      AND dia_semana = d
);

-- 7. Notificaciones de prueba para dueno1@negocio.pe
INSERT INTO notificaciones (id, negocio_id, usuario_id, tipo_evento, canal, destinatario, titulo, cuerpo, estado)
SELECT
    v.id,
    v.negocio_id,
    u.id,
    v.tipo_evento::evento_notificacion,
    v.canal::canal_notificacion,
    v.destinatario,
    v.titulo,
    v.cuerpo,
    v.estado::estado_notificacion
FROM (
    VALUES
        (
            'f0000000-0000-0000-0000-000000000001'::uuid,
            'a0000000-0000-0000-0000-000000000001'::uuid,
            'TICKET_CREADO',
            'PUSH',
            'dueno1@negocio.pe',
            'Nuevo cliente en cola',
            'Carlos Prueba se unió a la cola de Sucursal Central.',
            'ENVIADO'
        ),
        (
            'f0000000-0000-0000-0000-000000000002'::uuid,
            'a0000000-0000-0000-0000-000000000001'::uuid,
            'COMPRA_CONFIRMADA',
            'CORREO',
            'dueno1@negocio.pe',
            'Compra de stock confirmada',
            'Ingreso de mercadería registrado en Sucursal Central.',
            'ENVIADO'
        )
) AS v(id, negocio_id, tipo_evento, canal, destinatario, titulo, cuerpo, estado)
JOIN usuarios u ON u.correo = 'dueno1@negocio.pe'
ON CONFLICT (id) DO NOTHING;

COMMIT;

-- Verificación rápida
SELECT u.correo, u.es_admin_global, r.codigo AS rol, m.negocio_id
FROM usuarios u
LEFT JOIN miembros_negocio m ON m.usuario_id = u.id
LEFT JOIN roles r ON r.id = m.rol_id
WHERE u.correo IN (
    'superadmin@peluquerias.bo',
    'dueno1@negocio.pe',
    'cajero1@negocio.pe',
    'barbero1@negocio.pe',
    'cliente1@correo.pe'
)
ORDER BY u.correo;
