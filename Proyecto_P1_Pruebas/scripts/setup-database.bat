@echo off
setlocal enabledelayedexpansion

echo ========================================
echo   Configuracion de restaurante_db
echo ========================================
echo.

:: Conexion PostgreSQL
set /p DB_HOST="Host [localhost]: "
if "!DB_HOST!"=="" set DB_HOST=localhost

set /p DB_PORT="Puerto [5432]: "
if "!DB_PORT!"=="" set DB_PORT=5432

set /p DB_USER="Usuario [postgres]: "
if "!DB_USER!"=="" set DB_USER=postgres

set /p DB_PASS="Contraseña: "

set PGPASSWORD=!DB_PASS!

:: Verificar psql
where psql >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] psql no encontrado en PATH.
    echo Instale PostgreSQL o agregue psql al PATH.
    goto :end
)

echo.
echo [INFO] Verificando base de datos...

:: Crear DB si no existe
psql -h !DB_HOST! -p !DB_PORT! -U !DB_USER! -d postgres -tc "SELECT 1 FROM pg_database WHERE datname='restaurante_db'" | findstr "1" >nul 2>&1
if %errorlevel% neq 0 (
    echo [INFO] Creando restaurante_db...
    psql -h !DB_HOST! -p !DB_PORT! -U !DB_USER! -d postgres -c "CREATE DATABASE restaurante_db" >nul 2>&1
    if %errorlevel% neq 0 (
        echo [ERROR] No se pudo crear la base de datos.
        goto :end
    )
    echo [OK] Base de datos creada.
) else (
    echo [OK] Base de datos ya existe.
)

:: Ejecutar schema
echo [INFO] Ejecutando schema.sql...
psql -h !DB_HOST! -p !DB_PORT! -U !DB_USER! -d restaurante_db -f "%~dp0..\database\schema.sql" >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Error al ejecutar schema.sql.
    goto :end
)
echo [OK] Schema aplicado correctamente.

:: Seed data
echo.
set /p SEED_CONFIRM="¿Insertar datos de ejemplo? (s/n) [n]: "
if /i "!SEED_CONFIRM!"=="s" (
    echo [INFO] Ejecutando seed.sql...
    psql -h !DB_HOST! -p !DB_PORT! -U !DB_USER! -d restaurante_db -f "%~dp0..\database\seed.sql" >nul 2>&1
    if %errorlevel% neq 0 (
        echo [ERROR] Error al ejecutar seed.sql.
        goto :end
    )
    echo [OK] Datos de ejemplo insertados.
) else (
    echo [INFO] Seed omitido.
)

echo.
echo ========================================
echo   Configuracion completada
echo ========================================

:end
set PGPASSWORD=
endlocal
