# Entregable 4: Diagrama Visual ER v2 (Mermaid - Español)

## Vista 1: Multi-Tenancy, Geografía, Identidad, Cuotas SaaS y Auditoría

```mermaid
erDiagram
    paises ||--o{ departamentos : "contiene"
    departamentos ||--o{ ciudades : "contiene"
    ciudades ||--o{ establecimientos : "ubica"
    ciudades ||--o{ clientes : "ciudad_defecto"

    negocios ||--o{ establecimientos : "posee"
    establecimientos ||--o{ fotos_establecimiento : "tiene"
    negocios ||--o{ miembros_negocio : "tiene"
    usuarios ||--o{ miembros_negocio : "pertenece"
    roles ||--o{ miembros_negocio : "asigna"
    roles ||--o{ rol_permisos : "otorga"
    permisos ||--o{ rol_permisos : "incluido_en"

    planes_suscripcion ||--o{ suscripciones_negocio : "define_cuotas"
    negocios ||--o{ suscripciones_negocio : "contrata"
    suscripciones_negocio ||--o{ pagos_saas : "factura"

    usuarios ||--|| clientes : "perfil_global"
    usuarios ||--o{ dispositivos_usuario : "tokens_push"
    clientes ||--o{ clientes_favoritos : "guarda"
    establecimientos ||--o{ clientes_favoritos : "favorito"
    negocios ||--o{ auditoria_logs : "registra"
```

## Vista 2: Empleados, Servicios, Horarios, Productos, POS y Ganancias

```mermaid
erDiagram
    negocios ||--o{ empleados : "contrata"
    empleados ||--o{ empleado_establecimientos : "trabaja_en"
    establecimientos ||--o{ empleado_establecimientos : "cuenta_con"

    categorias_servicio ||--o{ servicios : "agrupa"
    servicios ||--o{ servicios_establecimiento : "configura"
    servicios ||--o{ servicios_empleado : "personaliza"

    empleados ||--o{ horarios_empleado : "turnos"
    empleados ||--o{ ausencias_empleado : "ausencias"
    establecimientos ||--o{ feriados_establecimiento : "feriados"

    categorias_producto ||--o{ productos : "agrupa"
    productos ||--o{ inventario_establecimiento : "stock"
    productos ||--o{ movimientos_inventario : "kardex"
    proveedores ||--o{ compras_stock : "abastece"
    compras_stock ||--|{ detalle_compras_stock : "detalla"

    establecimientos ||--o{ turnos_caja : "abre"
    establecimientos ||--o{ gastos_establecimiento : "registra_egresos"
    turnos_caja ||--o{ ordenes_venta : "registra"
    ordenes_venta ||--|{ detalle_ordenes_venta : "detalla"
    ordenes_venta ||--|{ pagos_clientes : "cobra"
    empleados ||--o| reglas_comision_empleado : "configura"
    detalle_ordenes_venta ||--o{ comisiones_generadas : "genera"
    liquidaciones_comision ||--o{ comisiones_generadas : "liquida"
```

## Vista 3: Colas, Fidelidad (15 Cortes), Social (Tipo TikTok) y Reputación

```mermaid
erDiagram
    establecimientos ||--o{ citas_programadas : "reserva"
    establecimientos ||--o{ tickets_cola : "encola"
    empleados ||--o{ tickets_cola : "atiende"
    tickets_cola ||--|{ ticket_servicios : "incluye"
    tickets_cola ||--|{ historial_estados_ticket : "audita"
    tickets_cola ||--o| calificaciones : "califica"

    reglas_fidelidad ||--o{ cupones : "emite"
    clientes ||--o{ cupones : "acumula"
    cupones ||--o| canjes_cupon : "redime"
    ordenes_venta ||--o{ canjes_cupon : "aplica"

    establecimientos ||--o{ publicaciones : "publica"
    publicaciones ||--o{ reacciones_publicacion : "recibe_likes"
    publicaciones ||--o{ comentarios_publicacion : "recibe_comentarios"
    clientes ||--o{ seguidores_establecimiento : "sigue"
    usuarios ||--o{ notificaciones : "recibe"
    tickets_cola ||--o{ eventos_outbox : "emite_a_redis"
    usuarios ||--o{ claves_idempotencia : "protege_reintentos"
```
