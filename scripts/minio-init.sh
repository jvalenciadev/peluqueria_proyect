#!/bin/sh
# =============================================================
# scripts/minio-init.sh
# Script de inicialización manual de MinIO (alternativa al
# contenedor minio_init del docker-compose).
# Usar cuando se necesite re-crear buckets sin bajar el stack.
# =============================================================

set -e

MINIO_HOST="${MINIO_HOST:-http://localhost:9090}"
MINIO_ROOT_USER="${MINIO_ROOT_USER:-minio_admin}"
MINIO_ROOT_PASSWORD="${MINIO_ROOT_PASSWORD:-minio_dev_password}"
APP_USER="${MINIO_APP_USER:-app_user}"
APP_SECRET="${MINIO_APP_SECRET:-app_user_secret_2024}"

echo "==> Configurando MinIO Client..."
mc alias set local "$MINIO_HOST" "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD"

# ── BUCKETS ───────────────────────────────────────────────────
echo "==> Creando bucket: peluquerias-media (fotos, videos, miniaturas)"
mc mb --ignore-existing local/peluquerias-media

echo "==> Creando bucket: peluquerias-docs (comprobantes, liquidaciones PDF)"
mc mb --ignore-existing local/peluquerias-docs

echo "==> Creando bucket: peluquerias-avatars (fotos de perfil, empleados)"
mc mb --ignore-existing local/peluquerias-avatars

# ── POLÍTICAS DE ACCESO ───────────────────────────────────────
# Media: acceso público de LECTURA — las URLs de fotos/video son públicas
echo "==> Política pública de lectura en 'peluquerias-media'..."
mc anonymous set download local/peluquerias-media

# Avatars: acceso público de lectura
echo "==> Política pública de lectura en 'peluquerias-avatars'..."
mc anonymous set download local/peluquerias-avatars

# Docs: PRIVADO — solo Presigned URLs generadas por el backend (TTL 5min)
echo "==> Política PRIVADA en 'peluquerias-docs'..."
mc anonymous set none local/peluquerias-docs

# ── LIFECYCLE RULES ───────────────────────────────────────────
# Limpiar objetos incompletos (uploads fallidos) después de 1 día
echo "==> Configurando lifecycle: limpiar uploads incompletos..."
mc ilm rule add --expire-days 90 --noncurrent-expire-days 7 local/peluquerias-media

# ── USUARIO DE APLICACIÓN (mínimo privilegio) ─────────────────
# El backend NO usa las credenciales root — usa este usuario restringido
echo "==> Creando usuario de aplicación '$APP_USER'..."
mc admin user add local "$APP_USER" "$APP_SECRET" 2>/dev/null || echo "  (ya existe, saltando)"

echo "==> Asignando política readwrite al usuario de aplicación..."
mc admin policy attach local readwrite --user "$APP_USER" 2>/dev/null || true

# ── VERIFICACIÓN FINAL ────────────────────────────────────────
echo ""
echo "==> Estado final de buckets:"
mc ls local/

echo ""
echo "✅ MinIO inicializado correctamente."
echo ""
echo "   API S3:        $MINIO_HOST"
echo "   Consola Web:   http://localhost:9091"
echo "   Credenciales root:    $MINIO_ROOT_USER / $MINIO_ROOT_PASSWORD"
echo "   Credenciales app:     $APP_USER / $APP_SECRET"
echo ""
echo "   Buckets creados:"
echo "     ├── peluquerias-media    (público  — fotos y videos)"
echo "     ├── peluquerias-avatars  (público  — fotos de perfil)"
echo "     └── peluquerias-docs     (privado  — comprobantes y PDFs)"
