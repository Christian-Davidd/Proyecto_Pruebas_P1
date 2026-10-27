#!/usr/bin/env bash
set -euo pipefail

echo "========================================"
echo "  Configuración de restaurante_db"
echo "========================================"
echo

# Conexión PostgreSQL
read -rp "Host [localhost]: " DB_HOST
DB_HOST="${DB_HOST:-localhost}"

read -rp "Puerto [5432]: " DB_PORT
DB_PORT="${DB_PORT:-5432}"

read -rp "Usuario [postgres]: " DB_USER
DB_USER="${DB_USER:-postgres}"

read -rsp "Contraseña: " DB_PASS
echo
export PGPASSWORD="$DB_PASS"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
DB_DIR="$SCRIPT_DIR/../database"

# Verificar psql
if ! command -v psql &>/dev/null; then
    echo "[ERROR] psql no encontrado en PATH."
    echo "Instale PostgreSQL o agregue psql al PATH."
    exit 1
fi

echo
echo "[INFO] Verificando base de datos..."

# Crear DB si no existe
DB_EXISTS=$(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='restaurante_db'" 2>/dev/null || true)

if [ "$DB_EXISTS" != "1" ]; then
    echo "[INFO] Creando restaurante_db..."
    psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -c "CREATE DATABASE restaurante_db" >/dev/null 2>&1
    if [ $? -ne 0 ]; then
        echo "[ERROR] No se pudo crear la base de datos."
        exit 1
    fi
    echo "[OK] Base de datos creada."
else
    echo "[OK] Base de datos ya existe."
fi

# Ejecutar schema
echo "[INFO] Ejecutando schema.sql..."
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d restaurante_db -f "$DB_DIR/schema.sql" >/dev/null 2>&1
if [ $? -ne 0 ]; then
    echo "[ERROR] Error al ejecutar schema.sql."
    exit 1
fi
echo "[OK] Schema aplicado correctamente."

# Seed data
echo
read -rp "¿Insertar datos de ejemplo? (s/n) [n]: " SEED_CONFIRM
if [ "${SEED_CONFIRM,,}" = "s" ]; then
    echo "[INFO] Ejecutando seed.sql..."
    psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d restaurante_db -f "$DB_DIR/seed.sql" >/dev/null 2>&1
    if [ $? -ne 0 ]; then
        echo "[ERROR] Error al ejecutar seed.sql."
        exit 1
    fi
    echo "[OK] Datos de ejemplo insertados."
else
    echo "[INFO] Seed omitido."
fi

echo
echo "========================================"
echo "  Configuración completada"
echo "========================================"

unset PGPASSWORD
