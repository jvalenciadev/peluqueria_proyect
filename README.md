# Plataforma SaaS Multi-Tenant para Peluquerías y Barberías (Bolivia)

Arquitectura de base de datos relacional y geoespacial de alta concurrencia diseñada para soportar más de 20,000 usuarios activos a nivel nacional. Implementada sobre **PostgreSQL 16 + PostGIS 3.4** y **Redis 7**.

---

## 🚀 Características Principales

1. **Multi-Tenancy con Aislamiento Estricto:**
   - Implementado mediante **PostgreSQL Row Level Security (RLS)** obligatorio (`FORCE ROW LEVEL SECURITY`) con discriminación por tenant (`X-Business-Id`) a nivel de tupla física.
2. **Algoritmo de Colas en Tiempo Real con Advisory Locks:**
   - Control de turnos y sillones por barbero con `pg_advisory_xact_lock` e índice condicional único `uq_posicion_cola_activa` para prevenir condiciones de carrera.
   - Cálculo dinámico de tiempos estimados de atención (ETA) y compactación automática de colas por cancelaciones o ausencias.
3. **Búsqueda Geoespacial PostGIS:**
   - Localización de barberías cercanas por coordenadas GPS mediante la función `buscar_establecimientos_cercanos()` con indexación GiST.
4. **Punto de Venta (POS) y Stock Automatizado:**
   - Apertura y cierre de turnos de caja, pagos combinados (Efectivo, QR Simple, Tigo Money).
   - Triggers de actualización de inventario por compras y ventas en tiempo real, kárdex y control de margen de ganancia.
5. **Comisiones y Liquidaciones:**
   - Registro de comisiones por corte y producto para profesionales, con generación de liquidaciones de sueldo periódicas.
6. **Fidelidad Global (15 Cortes Gratis):**
   - Reglas de lealtad automáticas administradas por el SuperAdmin o negocio, con cupones únicos y sistema de reembolsos inter-negocio.
7. **Feed Social Tipo TikTok y Reseñas:**
   - Soporte para videos verticales (Reels), likes, comentarios anidados y cálculo automático del promedio de estrellas del local.
8. **Seguridad y Hardening:**
   - Rate limiting con Token Bucket en Redis, autenticación JWT RS256 de 15 minutos con revocación en tiempo real, y Presigned URLs seguras para subida de medios.

---

## 📁 Estructura del Repositorio

```text
├── docker-compose.yml              # PostgreSQL 16 + PostGIS (5846) y Redis 7 (6389)
├── .gitignore
├── README.md
├── sql/
│   ├── 00-schema.sql               # Pure DDL: 58 tablas, triggers, RLS, PostGIS y Outbox
│   ├── 01-seeds-referencia.sql     # Catálogos base: países, departamentos, roles, planes SaaS
│   ├── 02-seed-datos-prueba.sql    # Semillas masivas de prueba: clientes, barberías, ventas, colas
│   └── 03-consultas-revision.sql   # Consultas de verificación operativa y analítica
└── docs/
    ├── 01-analisis-funcional-y-arquitectura.md
    ├── 02-modelo-er-y-diccionario.md
    ├── 03-diagrama-er-mermaid.md
    ├── 04-algoritmos-de-colas.md
    ├── 05-casos-de-prueba.md
    ├── 06-seguridad-y-mitigacion-amenazas.md
    └── api_consulta.md             # Catálogo exhaustivo de endpoints RESTful (/api/v1/)
```

---

## 🛠️ Puesta en Marcha Local

### 1. Iniciar Contenedores Docker
```bash
docker compose up -d
```
- **PostgreSQL + PostGIS:** `localhost:5846` (`peluquerias_saas`)
- **Redis:** `localhost:6389`

### 2. Sembrar Datos de Prueba
```bash
docker exec -i peluquerias_saas_pg psql -U postgres -d peluquerias_saas < sql/02-seed-datos-prueba.sql
```

### 3. Ejecutar Consultas de Verificación
```bash
docker exec -i peluquerias_saas_pg psql -U postgres -d peluquerias_saas < sql/03-consultas-revision.sql
```
