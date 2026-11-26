-- ============================================================================
-- CONSULTAS SQL DE REVISIÓN OPERATIVA, ANALÍTICA, FINANCIERA Y AUDITORÍA (20)
-- ============================================================================

-- 1. Resumen general de registros por tabla principal
SELECT 'negocios' AS tabla, COUNT(*) AS total FROM negocios
UNION ALL SELECT 'establecimientos', COUNT(*) FROM establecimientos
UNION ALL SELECT 'empleados', COUNT(*) FROM empleados
UNION ALL SELECT 'clientes', COUNT(*) FROM clientes
UNION ALL SELECT 'servicios', COUNT(*) FROM servicios
UNION ALL SELECT 'productos', COUNT(*) FROM productos
UNION ALL SELECT 'citas_programadas', COUNT(*) FROM citas_programadas
UNION ALL SELECT 'tickets_cola', COUNT(*) FROM tickets_cola
UNION ALL SELECT 'ordenes_venta', COUNT(*) FROM ordenes_venta
UNION ALL SELECT 'pagos_clientes', COUNT(*) FROM pagos_clientes
UNION ALL SELECT 'comisiones_generadas', COUNT(*) FROM comisiones_generadas
UNION ALL SELECT 'cupones', COUNT(*) FROM cupones
UNION ALL SELECT 'publicaciones', COUNT(*) FROM publicaciones
UNION ALL SELECT 'comentarios_publicacion', COUNT(*) FROM comentarios_publicacion
UNION ALL SELECT 'auditoria_logs', COUNT(*) FROM auditoria_logs
UNION ALL SELECT 'eventos_outbox', COUNT(*) FROM eventos_outbox
ORDER BY total DESC;

-- 2. Cola en vivo por establecimiento y empleado
SELECT
    n.nombre AS negocio,
    e.nombre AS establecimiento,
    emp.nombre_publico AS barbero,
    t.numero_ticket,
    t.estado,
    t.posicion_cola,
    t.duracion_total_estimada_min AS min_est,
    t.precio_total,
    COALESCE(u.nombre_completo, t.nombre_invitado) AS cliente
FROM tickets_cola t
JOIN negocios n ON n.id = t.negocio_id
JOIN establecimientos e ON e.id = t.establecimiento_id
JOIN empleados emp ON emp.id = t.empleado_id
LEFT JOIN clientes c ON c.id = t.cliente_id
LEFT JOIN usuarios u ON u.id = c.usuario_id
WHERE t.estado IN ('EN_ATENCION', 'LLAMADO', 'ESPERANDO', 'PAUSADO')
ORDER BY e.nombre, emp.nombre_publico, t.posicion_cola;

-- 3. Tiempo estimado de espera total por barbero (carga de cola actual)
SELECT
    e.nombre AS establecimiento,
    emp.nombre_publico AS barbero,
    COUNT(t.id) AS tickets_activos,
    COALESCE(SUM(t.duracion_total_estimada_min), 0) AS minutos_cola_estimados
FROM empleados emp
JOIN empleado_establecimientos ee ON ee.empleado_id = emp.id AND ee.esta_activo = true
JOIN establecimientos e ON e.id = ee.establecimiento_id
LEFT JOIN tickets_cola t ON t.empleado_id = emp.id
    AND t.establecimiento_id = e.id
    AND t.estado IN ('ESPERANDO', 'LLAMADO', 'EN_ATENCION', 'PAUSADO')
GROUP BY e.nombre, emp.nombre_publico
ORDER BY e.nombre, minutos_cola_estimados ASC;

-- 4. Búsqueda geoespacial PostGIS (5 km alrededor de Miraflores)
SELECT * FROM buscar_establecimientos_cercanos(-12.1210, -77.0290, 5000, NULL, 10);

-- 5. Búsqueda geoespacial PostGIS (10 km alrededor de San Isidro)
SELECT * FROM buscar_establecimientos_cercanos(-12.0980, -77.0350, 10000, NULL, 10);

-- 6. Reporte de Ventas, Ingresos y Ganancia Bruta por Negocio
SELECT
    n.nombre AS negocio,
    COUNT(DISTINCT o.id) AS total_ordenes,
    SUM(o.subtotal) AS subtotal_ventas,
    SUM(o.descuento_total) AS descuentos,
    SUM(o.total_cobrado) AS ingresos_netos,
    SUM(o.ganancia_bruta) AS ganancia_bruta_total
FROM ordenes_venta o
JOIN negocios n ON n.id = o.negocio_id
GROUP BY n.id, n.nombre
ORDER BY ingresos_netos DESC;

-- 7. Desglose de ingresos por Método de Pago
SELECT
    p.tipo_pago,
    COUNT(*) AS transacciones,
    SUM(p.monto) AS monto_total
FROM pagos_clientes p
WHERE p.estado_pago = 'EXITOSO'
GROUP BY p.tipo_pago
ORDER BY monto_total DESC;

-- 8. Ranking de Productos más vendidos y su ganancia real
SELECT
    pr.sku,
    pr.nombre AS producto,
    cp.nombre AS categoria,
    SUM(d.cantidad) AS unidades_vendidas,
    SUM(d.subtotal_linea) AS ingresos,
    SUM(d.ganancia_linea) AS ganancia_real
FROM detalle_ordenes_venta d
JOIN productos pr ON pr.id = d.producto_id
JOIN categorias_producto cp ON cp.id = pr.categoria_id
WHERE d.tipo_item = 'PRODUCTO'
GROUP BY pr.id, pr.sku, pr.nombre, cp.nombre
ORDER BY ganancia_real DESC;

-- 9. Alertas de Stock Bajo en Inventario
SELECT
    e.nombre AS establecimiento,
    pr.sku,
    pr.nombre AS producto,
    inv.stock_actual,
    inv.stock_minimo
FROM inventario_establecimiento inv
JOIN establecimientos e ON e.id = inv.establecimiento_id
JOIN productos pr ON pr.id = inv.producto_id
WHERE inv.stock_actual <= inv.stock_minimo + 30
ORDER BY inv.stock_actual ASC;

-- 10. Liquidación de Comisiones por Empleado
SELECT
    n.nombre AS negocio,
    emp.nombre_publico AS barbero,
    COUNT(cg.id) AS items_atendidos,
    SUM(cg.monto_base) AS base_comisionable,
    SUM(cg.monto_comision) AS comision_ganada,
    SUM(cg.monto_comision) FILTER (WHERE cg.esta_pagada = false) AS pendiente_pago
FROM comisiones_generadas cg
JOIN empleados emp ON emp.id = cg.empleado_id
JOIN negocios n ON n.id = cg.negocio_id
GROUP BY n.nombre, emp.nombre_publico
ORDER BY comision_ganada DESC;

-- 11. Cierres y Turnos de Caja por Establecimiento
SELECT
    e.nombre AS establecimiento,
    u.nombre_completo AS cajero,
    tc.monto_apertura,
    tc.monto_esperado,
    tc.monto_cierre_real,
    tc.diferencia,
    tc.abierto_en,
    tc.cerrado_en
FROM turnos_caja tc
JOIN establecimientos e ON e.id = tc.establecimiento_id
JOIN usuarios u ON u.id = tc.usuario_cajero_id
ORDER BY tc.abierto_en DESC;

-- 12. Cupones de Fidelidad (15 cortes) y Canjes realizados
SELECT
    c.codigo,
    u.nombre_completo AS cliente,
    c.financiado_por,
    c.porcentaje_descuento,
    c.estado,
    cc.monto_descontado,
    cc.requiere_reembolso_saas
FROM cupones c
JOIN clientes cl ON cl.id = c.cliente_id
JOIN usuarios u ON u.id = cl.usuario_id
LEFT JOIN canjes_cupon cc ON cc.cupon_id = c.id
ORDER BY c.emitido_en DESC;

-- 13. Uso actual vs. Cuotas del Plan SaaS por Negocio (SuperAdmin)
SELECT
    n.nombre AS negocio,
    ps.nombre AS plan,
    (SELECT COUNT(*) FROM establecimientos e WHERE e.negocio_id = n.id AND e.eliminado_en IS NULL) AS estab_usados,
    (ps.max_establecimientos + sn.extra_establecimientos) AS estab_limite,
    (SELECT COUNT(*) FROM empleados emp WHERE emp.negocio_id = n.id AND emp.eliminado_en IS NULL) AS emp_usados,
    (ps.max_empleados + sn.extra_empleados) AS emp_limite,
    (SELECT COUNT(*) FROM productos pr WHERE pr.negocio_id = n.id AND pr.eliminado_en IS NULL) AS prod_usados,
    (ps.max_productos + sn.extra_productos) AS prod_limite
FROM negocios n
JOIN suscripciones_negocio sn ON sn.negocio_id = n.id AND sn.estado IN ('PRUEBA', 'ACTIVA', 'MORA')
JOIN planes_suscripcion ps ON ps.id = sn.plan_id;

-- 14. Agenda de Citas Programadas Próximas
SELECT
    e.nombre AS establecimiento,
    emp.nombre_publico AS barbero,
    COALESCE(u.nombre_completo, cp.nombre_invitado) AS cliente,
    cp.inicio_programado,
    cp.fin_programado,
    cp.estado
FROM citas_programadas cp
JOIN establecimientos e ON e.id = cp.establecimiento_id
JOIN empleados emp ON emp.id = cp.empleado_id
LEFT JOIN clientes c ON c.id = cp.cliente_id
LEFT JOIN usuarios u ON u.id = c.usuario_id
ORDER BY cp.inicio_programado ASC
LIMIT 20;

-- 15. Feed Social tipo TikTok (ranking por engagement)
SELECT
    e.nombre AS establecimiento,
    emp.nombre_publico AS autor,
    p.tipo_media,
    p.descripcion,
    p.conteo_vistas,
    p.conteo_likes,
    p.conteo_comentarios
FROM publicaciones p
JOIN establecimientos e ON e.id = p.establecimiento_id
LEFT JOIN empleados emp ON emp.id = p.empleado_id
ORDER BY p.conteo_likes DESC, p.conteo_vistas DESC
LIMIT 15;

-- 16. Top Establecimientos por Reputación y Seguidores
SELECT
    e.nombre AS establecimiento,
    c.nombre AS ciudad,
    e.calificacion_promedio,
    e.cantidad_resenas,
    (SELECT COUNT(*) FROM seguidores_establecimiento s WHERE s.establecimiento_id = e.id) AS seguidores
FROM establecimientos e
JOIN ciudades c ON c.id = e.ciudad_id
ORDER BY e.calificacion_promedio DESC, seguidores DESC;

-- 17. Historial de Estados de Tickets (incluyendo transferencias)
SELECT
    t.numero_ticket,
    h.estado_anterior,
    h.estado_nuevo,
    h.motivo,
    h.cambiado_en
FROM historial_estados_ticket h
JOIN tickets_cola t ON t.id = h.ticket_id
ORDER BY h.cambiado_en DESC
LIMIT 25;

-- 18. Eventos Outbox para Redis Pub/Sub y Auditoría Global
SELECT estado, COUNT(*) AS cantidad FROM eventos_outbox GROUP BY estado;
SELECT tabla_afectada, accion, COUNT(*) AS eventos FROM auditoria_logs GROUP BY tabla_afectada, accion ORDER BY eventos DESC LIMIT 15;
