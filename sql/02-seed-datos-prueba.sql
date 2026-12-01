-- ============================================================================
-- DATOS DE PRUEBA MASIVOS (100 CLIENTES, 5 NEGOCIOS, 10 SUCURSALES, 20 EMPLEADOS,
-- CITAS, COLAS COMPLETAS, CAJA, POS, COMISIONES, CUPONES, SOCIAL Y NOTIFICACIONES)
-- ============================================================================

BEGIN;

DO $$
DECLARE
    v_superadmin_id UUID := '00000000-0000-0000-0000-000000000001';
    v_negocios      UUID[] := ARRAY[
        'a0000000-0000-0000-0000-000000000001'::UUID,
        'a0000000-0000-0000-0000-000000000002'::UUID,
        'a0000000-0000-0000-0000-000000000003'::UUID,
        'a0000000-0000-0000-0000-000000000004'::UUID,
        'a0000000-0000-0000-0000-000000000005'::UUID
    ];
    v_estabs        UUID[] := ARRAY[
        'b0000000-0000-0000-0000-000000000001'::UUID,
        'b0000000-0000-0000-0000-000000000002'::UUID,
        'b0000000-0000-0000-0000-000000000003'::UUID,
        'b0000000-0000-0000-0000-000000000004'::UUID,
        'b0000000-0000-0000-0000-000000000005'::UUID,
        'b0000000-0000-0000-0000-000000000006'::UUID,
        'b0000000-0000-0000-0000-000000000007'::UUID,
        'b0000000-0000-0000-0000-000000000008'::UUID,
        'b0000000-0000-0000-0000-000000000009'::UUID,
        'b0000000-0000-0000-0000-000000000010'::UUID
    ];
    v_ciudades      UUID[] := ARRAY[
        '33333333-3333-3333-3333-333333333331'::UUID,
        '33333333-3333-3333-3333-333333333332'::UUID,
        '33333333-3333-3333-3333-333333333333'::UUID,
        '33333333-3333-3333-3333-333333333334'::UUID,
        '33333333-3333-3333-3333-333333333335'::UUID
    ];
    v_planes        UUID[] := ARRAY[
        '55555555-5555-5555-5555-555555555553'::UUID,
        '55555555-5555-5555-5555-555555555552'::UUID,
        '55555555-5555-5555-5555-555555555554'::UUID,
        '55555555-5555-5555-5555-555555555553'::UUID,
        '55555555-5555-5555-5555-555555555552'::UUID
    ];
    v_emps          UUID[] := ARRAY[]::UUID[];
    v_clientes      UUID[] := ARRAY[]::UUID[];
    v_usuarios_cli  UUID[] := ARRAY[]::UUID[];
    v_cajeros       UUID[] := ARRAY[]::UUID[];
    v_turnos_caja   UUID[] := ARRAY[]::UUID[];
    v_u_id          UUID;
    v_c_id          UUID;
    v_emp_id        UUID;
    v_sub_id        UUID;
    v_dueno_id      UUID;
    v_cat_srv       UUID;
    v_srv_corte     UUID;
    v_srv_barba     UUID;
    v_srv_tinte     UUID;
    v_cat_prod      UUID;
    v_prod_cera     UUID;
    v_prod_aceite   UUID;
    v_prod_shampoo  UUID;
    v_turno_caja    UUID;
    v_orden_id      UUID;
    v_det_id        UUID;
    v_ticket_id     UUID;
    v_ticket_orig   UUID;
    v_pub_id        UUID;
    v_com_padre     UUID;
    v_cupon_id      UUID;
    v_est_idx       INT;
    v_neg_idx       INT;
    v_metodos_pago  tipo_pago_cliente[] := ARRAY['EFECTIVO', 'QR_SIMPLE', 'TIGO_MONEY', 'TARJETA_DEBITO', 'TARJETA_CREDITO', 'TRANSFERENCIA_BANCARIA'];
    i               INT;
    k               INT;
    v_pos           INT;
BEGIN
    INSERT INTO usuarios (id, correo, clave_hash, nombre_completo, telefono, es_admin_global)
    VALUES (v_superadmin_id, 'superadmin@pelusaas.pe', '$2b$10$demo_hash_superadmin', 'Super Administrador SaaS', '+51900000001', true)
    ON CONFLICT DO NOTHING;

    PERFORM set_config('app.usuario_actual_id', v_superadmin_id::text, true);
    PERFORM set_config('app.es_admin_global', 'true', true);

    -- 1. 100 Clientes Globales
    FOR i IN 1..100 LOOP
        v_u_id := gen_random_uuid();
        v_c_id := gen_random_uuid();
        INSERT INTO usuarios (id, correo, clave_hash, nombre_completo, telefono)
        VALUES (v_u_id, 'cliente' || i || '@correo.pe', '$2b$10$demo_cli_' || i, 'Cliente Nacional ' || i, '+519800' || LPAD(i::text, 5, '0'));
        INSERT INTO clientes (id, usuario_id, ciudad_defecto_id, cantidad_inasistencias)
        VALUES (v_c_id, v_u_id, v_ciudades[1 + (i % 5)], CASE WHEN i % 15 = 0 THEN 1 ELSE 0 END);
        v_usuarios_cli := array_append(v_usuarios_cli, v_u_id);
        v_clientes     := array_append(v_clientes, v_c_id);
    END LOOP;

    -- 2. 5 Negocios + Dueños + Suscripciones + Pagos SaaS
    INSERT INTO negocios (id, nombre, razon_social, ruc_nit, slug, descripcion, correo, telefono) VALUES
        (v_negocios[1], 'Barbería Royal Cut',    'Royal Cut SAC',      '20601111111', 'royal-cut',      'Especialistas en fade, barba y ritual facial.', 'hola@royalcut.pe', '+51911111111'),
        (v_negocios[2], 'Estudio Urban Fade',    'Urban Fade EIRL',    '20602222222', 'urban-fade',     'Estilo urbano y colorimetría moderna.',         'hola@urbanfade.pe', '+51922222222'),
        (v_negocios[3], 'Salón Prestige Lima',   'Prestige Peru SA',   '20603333333', 'prestige-lima',  'Peluquería unisex y spa capilar.',              'hola@prestige.pe', '+51933333333'),
        (v_negocios[4], 'Imperio Barber Club',   'Imperio Club SAC',   '20604444444', 'imperio-club',   'Barbería premium con zona lounge.',             'hola@imperio.pe',  '+51944444444'),
        (v_negocios[5], 'Arequipa Style Studio', 'Arequipa Style SRL', '20605555555', 'arequipa-style', 'Cortes modernos y cuidado de barba.',           'hola@aqpstyle.pe', '+51955555555');

    FOR i IN 1..5 LOOP
        v_sub_id   := gen_random_uuid();
        v_dueno_id := gen_random_uuid();
        INSERT INTO usuarios (id, correo, clave_hash, nombre_completo, telefono)
        VALUES (v_dueno_id, 'dueno' || i || '@negocio.pe', '$2b$10$demo_dueno', 'Dueño Negocio ' || i, '+5197000000' || i);
        v_cajeros := array_append(v_cajeros, v_dueno_id);

        INSERT INTO miembros_negocio (negocio_id, usuario_id, rol_id)
        VALUES (v_negocios[i], v_dueno_id, '44444444-4444-4444-4444-444444444441');

        INSERT INTO suscripciones_negocio (id, negocio_id, plan_id, estado, ciclo_facturacion, inicio_periodo_actual, fin_periodo_actual)
        VALUES (v_sub_id, v_negocios[i], v_planes[i], 'ACTIVA', CASE WHEN i = 3 THEN 'ANUAL'::ciclo_facturacion ELSE 'MENSUAL'::ciclo_facturacion END, now() - interval '15 days', now() + interval '15 days');

        INSERT INTO pagos_saas (negocio_id, suscripcion_id, monto, moneda, estado_pago, pasarela, id_transaccion_pasarela, inicio_periodo_facturado, fin_periodo_facturado, pagado_en)
        SELECT v_negocios[i], v_sub_id, p.precio_mensual, 'USD', 'EXITOSO', 'STRIPE', 'TX-SAAS-' || i || '-001', now() - interval '15 days', now() + interval '15 days', now() - interval '15 days'
        FROM planes_suscripcion p WHERE p.id = v_planes[i];
    END LOOP;

    -- 3. 10 Establecimientos (2 por negocio) + 30 Fotos
    INSERT INTO establecimientos (id, negocio_id, nombre, slug, direccion, ciudad_id, latitud, longitud, telefono) VALUES
        (v_estabs[1],  v_negocios[1], 'Royal Cut Miraflores',    'royal-miraflores',    'Av. José Larco 450',      '33333333-3333-3333-3333-333333333331', -12.121100, -77.029400, '+5114441001'),
        (v_estabs[2],  v_negocios[1], 'Royal Cut San Isidro',    'royal-san-isidro',    'Av. Conquistadores 620',  '33333333-3333-3333-3333-333333333332', -12.100500, -77.037200, '+5114441002'),
        (v_estabs[3],  v_negocios[2], 'Urban Fade Kennedy',      'urban-kennedy',       'Calle Shell 310',         '33333333-3333-3333-3333-333333333331', -12.122800, -77.028100, '+5114442001'),
        (v_estabs[4],  v_negocios[2], 'Urban Fade Surco',        'urban-surco',         'Av. Caminos del Inca 910','33333333-3333-3333-3333-333333333333', -12.132000, -76.991200, '+5114442002'),
        (v_estabs[5],  v_negocios[3], 'Prestige Camino Real',    'prestige-camino',     'Av. Camino Real 890',     '33333333-3333-3333-3333-333333333332', -12.096800, -77.034100, '+5114443001'),
        (v_estabs[6],  v_negocios[3], 'Prestige Jockey Plaza',   'prestige-jockey',     'Av. Javier Prado 4200',   '33333333-3333-3333-3333-333333333333', -12.085800, -76.976000, '+5114443002'),
        (v_estabs[7],  v_negocios[4], 'Imperio Pardo',           'imperio-pardo',       'Av. José Pardo 740',      '33333333-3333-3333-3333-333333333331', -12.119000, -77.035500, '+5114444001'),
        (v_estabs[8],  v_negocios[4], 'Imperio Cusco Wanchaq',   'imperio-cusco',       'Av. La Cultura 1200',     '33333333-3333-3333-3333-333333333335', -13.522640, -71.967339, '+5184444002'),
        (v_estabs[9],  v_negocios[5], 'AQP Style Yanahuara',     'aqp-yanahuara',       'Av. Ejército 520',        '33333333-3333-3333-3333-333333333334', -16.390500, -71.543200, '+5154445001'),
        (v_estabs[10], v_negocios[5], 'AQP Style Miraflores',    'aqp-miraflores',      'Av. Benavides 1550',      '33333333-3333-3333-3333-333333333331', -12.126500, -77.018800, '+5114445002');

    FOR i IN 1..10 LOOP
        v_neg_idx := 1 + ((i - 1) / 2);
        INSERT INTO fotos_establecimiento (negocio_id, establecimiento_id, url, descripcion, es_portada, orden) VALUES
            (v_negocios[v_neg_idx], v_estabs[i], 'https://cdn.pelusaas.pe/estab/' || i || '_1.webp', 'Fachada principal', true, 1),
            (v_negocios[v_neg_idx], v_estabs[i], 'https://cdn.pelusaas.pe/estab/' || i || '_2.webp', 'Estaciones de corte', false, 2),
            (v_negocios[v_neg_idx], v_estabs[i], 'https://cdn.pelusaas.pe/estab/' || i || '_3.webp', 'Zona de espera', false, 3);

        INSERT INTO feriados_establecimiento (negocio_id, establecimiento_id, fecha_feriado, nombre, esta_cerrado)
        VALUES (v_negocios[v_neg_idx], v_estabs[i], CURRENT_DATE + 45, 'Feriado Nacional', true);

        v_turno_caja := gen_random_uuid();
        INSERT INTO turnos_caja (id, negocio_id, establecimiento_id, usuario_cajero_id, monto_apertura, abierto_en)
        VALUES (v_turno_caja, v_negocios[v_neg_idx], v_estabs[i], v_cajeros[v_neg_idx], 200.00, now() - interval '4 hours');
        v_turnos_caja := array_append(v_turnos_caja, v_turno_caja);
    END LOOP;

    -- 4. 20 Empleados (2 por establecimiento) + Horarios + Ausencias + Comisiones
    FOR i IN 1..20 LOOP
        v_emp_id  := gen_random_uuid();
        v_est_idx := 1 + ((i - 1) / 2);
        v_neg_idx := 1 + ((v_est_idx - 1) / 2);

        INSERT INTO empleados (id, negocio_id, nombres, apellidos, nombre_publico, especialidad, fecha_contratacion)
        VALUES (v_emp_id, v_negocios[v_neg_idx], 'Barbero', 'Apellido ' || i, 'Barbero #' || i,
                CASE WHEN i % 3 = 0 THEN 'Colorimetría y Tinte' WHEN i % 2 = 0 THEN 'Barba y Navaja' ELSE 'Fade y Diseño' END,
                CURRENT_DATE - (i * 30));

        INSERT INTO empleado_establecimientos (negocio_id, empleado_id, establecimiento_id)
        VALUES (v_negocios[v_neg_idx], v_emp_id, v_estabs[v_est_idx]);

        INSERT INTO reglas_comision_empleado (negocio_id, empleado_id, porcentaje_servicio, porcentaje_producto)
        VALUES (v_negocios[v_neg_idx], v_emp_id, 50.00, 15.00);

        FOR k IN 1..6 LOOP
            INSERT INTO horarios_empleado (negocio_id, empleado_id, establecimiento_id, dia_semana, hora_inicio, hora_fin, es_descanso) VALUES
                (v_negocios[v_neg_idx], v_emp_id, v_estabs[v_est_idx], k, '09:00', '13:00', false),
                (v_negocios[v_neg_idx], v_emp_id, v_estabs[v_est_idx], k, '13:00', '14:00', true),
                (v_negocios[v_neg_idx], v_emp_id, v_estabs[v_est_idx], k, '14:00', '20:00', false);
        END LOOP;

        IF i <= 5 THEN
            INSERT INTO ausencias_empleado (negocio_id, empleado_id, establecimiento_id, tipo_ausencia, inicia_en, termina_en, notas)
            VALUES (v_negocios[v_neg_idx], v_emp_id, v_estabs[v_est_idx], 'PERMISO', now() + interval '5 days', now() + interval '6 days', 'Capacitación técnica');
        END IF;

        v_emps := array_append(v_emps, v_emp_id);
    END LOOP;

    -- 5. Servicios, Productos, Inventario, 100 Órdenes POS y Comisiones por negocio
    FOR i IN 1..5 LOOP
        v_cat_srv    := gen_random_uuid();
        v_srv_corte  := gen_random_uuid();
        v_srv_barba  := gen_random_uuid();
        v_srv_tinte  := gen_random_uuid();
        v_cat_prod   := gen_random_uuid();
        v_prod_cera  := gen_random_uuid();
        v_prod_aceite:= gen_random_uuid();
        v_prod_shampoo:= gen_random_uuid();

        INSERT INTO categorias_servicio (id, negocio_id, nombre, orden) VALUES (v_cat_srv, v_negocios[i], 'Servicios Generales', 1);
        INSERT INTO servicios (id, negocio_id, categoria_id, nombre, precio_base, duracion_base_min) VALUES
            (v_srv_corte, v_negocios[i], v_cat_srv, 'Corte Degradado / Fade', 45.00 + (i * 5), 35),
            (v_srv_barba, v_negocios[i], v_cat_srv, 'Perfilado de Barba',      30.00, 20),
            (v_srv_tinte, v_negocios[i], v_cat_srv, 'Tinte y Matizado',        95.00, 60);

        INSERT INTO servicios_establecimiento (negocio_id, establecimiento_id, servicio_id)
        SELECT v_negocios[i], e.id, s.id FROM establecimientos e CROSS JOIN servicios s
        WHERE e.negocio_id = v_negocios[i] AND s.negocio_id = v_negocios[i];

        INSERT INTO servicios_empleado (negocio_id, empleado_id, servicio_id, duracion_personalizada_min)
        SELECT v_negocios[i], emp.id, s.id, s.duracion_base_min - 5 FROM empleados emp CROSS JOIN servicios s
        WHERE emp.negocio_id = v_negocios[i] AND s.negocio_id = v_negocios[i];

        INSERT INTO categorias_producto (id, negocio_id, nombre) VALUES (v_cat_prod, v_negocios[i], 'Cuidado Capilar');
        INSERT INTO productos (id, negocio_id, categoria_id, sku, nombre, precio_costo, precio_venta) VALUES
            (v_prod_cera,    v_negocios[i], v_cat_prod, 'SKU-CERA-' || i,    'Cera Mate 120g',       22.00, 55.00),
            (v_prod_aceite,  v_negocios[i], v_cat_prod, 'SKU-ACEITE-' || i,  'Aceite Barba 50ml',    18.00, 48.00),
            (v_prod_shampoo, v_negocios[i], v_cat_prod, 'SKU-SHAMP-' || i,   'Shampoo Anticaída',    28.00, 68.00);

        INSERT INTO inventario_establecimiento (negocio_id, establecimiento_id, producto_id, stock_actual, stock_minimo)
        SELECT v_negocios[i], e.id, p.id, 60, 8 FROM establecimientos e CROSS JOIN productos p
        WHERE e.negocio_id = v_negocios[i] AND p.negocio_id = v_negocios[i];

        -- 20 Órdenes POS por negocio (100 órdenes totales)
        FOR k IN 1..20 LOOP
            v_orden_id := gen_random_uuid();
            v_est_idx  := ((i - 1) * 2) + 1 + (k % 2);
            v_emp_id   := v_emps[((v_est_idx - 1) * 2) + 1 + (k % 2)];

            INSERT INTO ordenes_venta (id, negocio_id, establecimiento_id, turno_caja_id, cliente_id, numero_comprobante, subtotal, total_cobrado)
            VALUES (v_orden_id, v_negocios[i], v_estabs[v_est_idx], v_turnos_caja[v_est_idx], v_clientes[1 + ((i * 20 + k) % 100)], 'B00' || i || '-' || LPAD(k::text, 4, '0'), 0, 0);

            v_det_id := gen_random_uuid();
            INSERT INTO detalle_ordenes_venta (id, negocio_id, orden_id, tipo_item, servicio_id, empleado_id, cantidad, precio_unitario, costo_unitario, subtotal_linea)
            VALUES (v_det_id, v_negocios[i], v_orden_id, 'SERVICIO', v_srv_corte, v_emp_id, 1, 45.00 + (i * 5), 0.00, 45.00 + (i * 5));

            INSERT INTO comisiones_generadas (negocio_id, empleado_id, detalle_orden_id, monto_base, porcentaje, monto_comision)
            VALUES (v_negocios[i], v_emp_id, v_det_id, 45.00 + (i * 5), 50.00, (45.00 + (i * 5)) * 0.50);

            IF k % 2 = 0 THEN
                v_det_id := gen_random_uuid();
                INSERT INTO detalle_ordenes_venta (id, negocio_id, orden_id, tipo_item, producto_id, empleado_id, cantidad, precio_unitario, costo_unitario, subtotal_linea)
                VALUES (v_det_id, v_negocios[i], v_orden_id, 'PRODUCTO', CASE WHEN k % 4 = 0 THEN v_prod_shampoo ELSE v_prod_cera END, v_emp_id, 1,
                        CASE WHEN k % 4 = 0 THEN 68.00 ELSE 55.00 END,
                        CASE WHEN k % 4 = 0 THEN 28.00 ELSE 22.00 END,
                        CASE WHEN k % 4 = 0 THEN 68.00 ELSE 55.00 END);

                INSERT INTO comisiones_generadas (negocio_id, empleado_id, detalle_orden_id, monto_base, porcentaje, monto_comision)
                VALUES (v_negocios[i], v_emp_id, v_det_id, CASE WHEN k % 4 = 0 THEN 68.00 ELSE 55.00 END, 15.00,
                        CASE WHEN k % 4 = 0 THEN 10.20 ELSE 8.25 END);
            END IF;

            INSERT INTO pagos_clientes (negocio_id, establecimiento_id, orden_id, cliente_id, tipo_pago, monto, referencia_externa)
            SELECT o.negocio_id, o.establecimiento_id, o.id, o.cliente_id, v_metodos_pago[1 + (k % 6)], o.total_cobrado, 'PAY-' || i || '-' || k
            FROM ordenes_venta o WHERE o.id = v_orden_id;
        END LOOP;
    END LOOP;

    -- 6. 30 Citas Programadas futuras
    FOR i IN 1..30 LOOP
        v_est_idx := 1 + (i % 10);
        v_neg_idx := 1 + ((v_est_idx - 1) / 2);
        v_emp_id  := v_emps[((v_est_idx - 1) * 2) + 1 + (i % 2)];
        INSERT INTO citas_programadas (negocio_id, establecimiento_id, empleado_id, cliente_id, inicio_programado, fin_programado, estado, notas)
        VALUES (v_negocios[v_neg_idx], v_estabs[v_est_idx], v_emp_id, v_clientes[1 + (i % 100)],
                now() + ((i + 1) || ' days')::interval + interval '10 hours',
                now() + ((i + 1) || ' days')::interval + interval '10 hours 35 minutes',
                'CONFIRMADA', 'Reserva futura #' || i);
    END LOOP;

    -- 7. 30 Tickets Completados (15 para Cliente 1 y 15 para Cliente 2 -> 2 cupones gratis) + Canje del 2do cupón
    FOR k IN 1..2 LOOP
        FOR i IN 1..15 LOOP
            v_ticket_id := gen_random_uuid();
            INSERT INTO tickets_cola (
                id, negocio_id, establecimiento_id, empleado_id, cliente_id, numero_ticket, fecha_cola,
                origen, modo_asignacion, estado, posicion_cola, duracion_total_estimada_min, precio_total,
                inicio_estimado_en, fin_estimado_en
            ) VALUES (
                v_ticket_id, v_negocios[1], v_estabs[1], v_emps[k], v_clientes[k], 'FID-' || k || '-' || LPAD(i::text, 2, '0'), CURRENT_DATE,
                'APP', 'MANUAL', 'ESPERANDO', 1, 30, 50.00, now() - ((16 - i) || ' hours')::interval, now() - ((15 - i) || ' hours')::interval
            );
            UPDATE tickets_cola SET estado = 'COMPLETADO', posicion_cola = NULL, completado_en = now() WHERE id = v_ticket_id;

            INSERT INTO calificaciones (negocio_id, establecimiento_id, ticket_id, cliente_id, empleado_id, puntuacion, comentario)
            VALUES (v_negocios[1], v_estabs[1], v_ticket_id, v_clientes[k], v_emps[k], CASE WHEN i % 5 = 0 THEN 4 ELSE 5 END, 'Atención excelente #' || i);
        END LOOP;
    END LOOP;

    -- Canjear el cupón de Cliente 2 en Estudio Urban Fade (Establecimiento 3)
    SELECT id INTO v_cupon_id FROM cupones WHERE cliente_id = v_clientes[2] AND estado = 'DISPONIBLE' LIMIT 1;
    IF v_cupon_id IS NOT NULL THEN
        v_orden_id := gen_random_uuid();
        INSERT INTO ordenes_venta (id, negocio_id, establecimiento_id, cliente_id, cupon_id, numero_comprobante, subtotal, descuento_total, total_cobrado)
        VALUES (v_orden_id, v_negocios[2], v_estabs[3], v_clientes[2], v_cupon_id, 'CUPON-0001', 55.00, 55.00, 0.00);
        INSERT INTO canjes_cupon (cupon_id, negocio_id, establecimiento_id, orden_id, monto_descontado)
        VALUES (v_cupon_id, v_negocios[2], v_estabs[3], v_orden_id, 55.00);
    END IF;

    -- 8. 60 Tickets en Cola en Vivo (3 activos por cada uno de los 20 empleados) + 5 Transferencias
    FOR k IN 1..20 LOOP
        v_est_idx := 1 + ((k - 1) / 2);
        v_neg_idx := 1 + ((v_est_idx - 1) / 2);
        FOR v_pos IN 1..3 LOOP
            v_ticket_id := gen_random_uuid();
            INSERT INTO tickets_cola (
                id, negocio_id, establecimiento_id, empleado_id, cliente_id, numero_ticket, fecha_cola,
                origen, modo_asignacion, estado, posicion_cola, duracion_total_estimada_min, precio_total,
                inicio_estimado_en, fin_estimado_en, llamado_en, iniciado_en
            ) VALUES (
                v_ticket_id, v_negocios[v_neg_idx], v_estabs[v_est_idx], v_emps[k], v_clientes[1 + ((k * 3 + v_pos) % 100)],
                'Q' || LPAD(k::text, 2, '0') || '-' || v_pos, CURRENT_DATE,
                CASE WHEN v_pos = 3 THEN 'PRESENCIAL'::origen_ticket ELSE 'APP'::origen_ticket END,
                CASE WHEN v_pos = 2 THEN 'AUTOMATICO'::modo_asignacion ELSE 'MANUAL'::modo_asignacion END,
                CASE WHEN v_pos = 1 THEN 'EN_ATENCION'::estado_ticket WHEN v_pos = 2 THEN 'LLAMADO'::estado_ticket ELSE 'ESPERANDO'::estado_ticket END,
                v_pos, 30, 50.00,
                now() + (((v_pos - 1) * 30) || ' minutes')::interval,
                now() + ((v_pos * 30) || ' minutes')::interval,
                CASE WHEN v_pos IN (1, 2) THEN now() - interval '2 minutes' ELSE NULL END,
                CASE WHEN v_pos = 1 THEN now() ELSE NULL END
            );
        END LOOP;
    END LOOP;

    -- 9. 25 Publicaciones tipo TikTok + Reacciones + Comentarios + 50 Seguidores
    FOR i IN 1..25 LOOP
        v_pub_id  := gen_random_uuid();
        v_emp_id  := v_emps[1 + (i % 20)];
        v_est_idx := 1 + (((i % 20)) / 2);
        v_neg_idx := 1 + ((v_est_idx - 1) / 2);

        INSERT INTO publicaciones (id, negocio_id, establecimiento_id, empleado_id, tipo_media, url_media, url_miniatura, duracion_seg, descripcion, etiquetas, conteo_vistas)
        SELECT
            v_pub_id, ee.negocio_id, ee.establecimiento_id, ee.empleado_id,
            CASE WHEN i % 4 = 0 THEN 'IMAGEN'::tipo_media_publicacion ELSE 'VIDEO'::tipo_media_publicacion END,
            'https://cdn.pelusaas.pe/media/reel_' || i || CASE WHEN i % 4 = 0 THEN '.webp' ELSE '.m3u8' END,
            'https://cdn.pelusaas.pe/thumbs/reel_' || i || '.webp',
            CASE WHEN i % 4 = 0 THEN NULL ELSE 18 + (i * 2) END,
            'Cambio de look #' || i || ' 🔥 Reserva tu turno en la app',
            ARRAY['fade', 'barberia', 'tendencia'],
            200 * i
        FROM empleado_establecimientos ee WHERE ee.empleado_id = v_emp_id LIMIT 1;

        FOR k IN 1..10 LOOP
            INSERT INTO reacciones_publicacion (publicacion_id, usuario_id)
            VALUES (v_pub_id, v_usuarios_cli[1 + ((i + k) % 100)]) ON CONFLICT DO NOTHING;
        END LOOP;

        v_com_padre := gen_random_uuid();
        INSERT INTO comentarios_publicacion (id, publicacion_id, usuario_id, contenido)
        VALUES (v_com_padre, v_pub_id, v_usuarios_cli[1 + (i % 100)], '¡Excelente degradado! ¿Tienen cupo hoy?');
        INSERT INTO comentarios_publicacion (publicacion_id, usuario_id, comentario_padre_id, contenido)
        VALUES (v_pub_id, v_superadmin_id, v_com_padre, '¡Sí! Puedes pedir tu ticket desde el botón de cola en vivo.');
    END LOOP;

    FOR i IN 1..50 LOOP
        INSERT INTO seguidores_establecimiento (cliente_id, establecimiento_id)
        VALUES (v_clientes[i], v_estabs[1 + (i % 10)]) ON CONFLICT DO NOTHING;
    END LOOP;

    -- 10. Seeds de Dispositivos Push, Favoritos, Proveedores, Compras de Stock, Gastos y Liquidación
    FOR i IN 1..50 LOOP
        INSERT INTO dispositivos_usuario (usuario_id, token_push, plataforma, modelo_dispositivo)
        VALUES (v_usuarios_cli[i], 'fcm_token_cli_' || i || '_' || SUBSTRING(gen_random_uuid()::text, 1, 8),
                CASE WHEN i % 2 = 0 THEN 'ANDROID'::plataforma_dispositivo ELSE 'IOS'::plataforma_dispositivo END,
                CASE WHEN i % 2 = 0 THEN 'Samsung Galaxy S23' ELSE 'iPhone 15 Pro' END)
        ON CONFLICT DO NOTHING;

        INSERT INTO clientes_favoritos (cliente_id, establecimiento_id, empleado_id)
        VALUES (v_clientes[i], v_estabs[1 + (i % 10)], v_emps[1 + (i % 20)])
        ON CONFLICT DO NOTHING;
    END LOOP;

    FOR i IN 1..5 LOOP
        INSERT INTO proveedores (negocio_id, nombre, contacto, telefono, nit)
        VALUES (v_negocios[i], 'Distribuidora Capilar Bolivia ' || i, 'Juan Pérez', '+5917001122' || i, '10203040' || i);

        INSERT INTO gastos_establecimiento (negocio_id, establecimiento_id, turno_caja_id, categoria, monto, descripcion)
        VALUES (v_negocios[i], v_estabs[((i - 1) * 2) + 1], v_turnos_caja[((i - 1) * 2) + 1], 'INSUMOS', 85.00, 'Compra de toallas y papel de cuello');

        INSERT INTO liquidaciones_comision (negocio_id, establecimiento_id, empleado_id, periodo_inicio, periodo_fin, total_comisiones, monto_pagado, tipo_pago, referencia_pago)
        VALUES (v_negocios[i], v_estabs[((i - 1) * 2) + 1], v_emps[((i - 1) * 4) + 1], CURRENT_DATE - 7, CURRENT_DATE, 350.00, 350.00, 'QR_SIMPLE', 'QR-PAGO-COM-' || i);
    END LOOP;

    RAISE NOTICE 'SEEDS MASIVOS COMPLETADOS.';
END;
$$;

COMMIT;
