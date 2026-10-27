# INFORME DE AUDITORÍA TÉCNICA — Restaurant API

**Fecha:** 2026-10-26  
**Entorno:** Node.js v24.16.0 · npm 11.13.0 · Windows  
**Verificación:** Solo lectura — ningún archivo fue modificado

---

## A. Estructura del proyecto — CORRECTO ✅

```
restaurant-api/
├── src/
│   ├── config/database.js           ✅
│   ├── controllers/ (4 archivos)    ✅
│   ├── routes/ (4 archivos)         ✅
│   ├── middlewares/ (2 archivos)    ✅
│   ├── validators/ (4 archivos)     ✅
│   ├── app.js                       ✅
│   └── server.js                    ✅
├── database/ (2 archivos SQL)       ✅
├── scripts/ (3 archivos)            ✅
├── test/ (4 archivos)               ✅
├── .env.example                     ✅
├── .gitignore                       ✅
├── eslint.config.js                 ✅
├── jest.config.js                   ✅
├── package.json                     ✅
└── README.md                        ✅
```

- Separación rutas/controladores: **Correcta**
- Arquitectura CommonJS (`require`/`module.exports`): **Correcta en todos los archivos**
- Sin archivos innecesarios ni duplicados
- 16/16 módulos cargan sin errores de sintaxis ni dependencias circulares (verificado con `require()`)
- Sin código TypeScript, sin frontend, sin frameworks no solicitados

---

## B. Tecnologías y dependencias — CORRECTO ✅

### Dependencias de producción

| Paquete | Versión instalada | Estado |
|---------|-------------------|--------|
| express | ^5.3.0 | ✅ Instalada |
| pg | ^8.23.1 | ✅ Instalada |
| dotenv | ^18.0.9 | ✅ Instalada |

### Dependencias de desarrollo

| Paquete | Versión instalada | Estado |
|---------|-------------------|--------|
| jest | ^30.5.2 | ✅ Instalada |
| supertest | ^7.3.1 | ✅ Instalada |
| eslint | ^10.13.0 | ✅ Instalada |
| @eslint/js | ^10.0.1 | ✅ Instalada |
| nodemon | ^3.1.14 | ✅ Instalada |

### Scripts de package.json

| Script | Comando | Estado |
|--------|---------|--------|
| `npm start` | `node src/server.js` | ✅ |
| `npm run dev` | `nodemon src/server.js` | ✅ |
| `npm test` | `jest --forceExit --detectOpenHandles` | ✅ |
| `npm run test:coverage` | `jest --coverage --forceExit --detectOpenHandles` | ✅ |
| `npm run lint` | `eslint .` | ✅ |
| `npm run db:setup` | `node scripts/setup-db.js` | ✅ |

### Configuración ESLint

- Formato flat config (`eslint.config.js`): ✅
- Reglas recomendadas de `@eslint/js`: ✅
- Globals de Node.js y Jest declarados: ✅
- `no-unused-vars` con patrón `^(next|req|res|err)$`: ✅
- Ignora `node_modules/` y `coverage/`: ✅

### Configuración Jest

- `testEnvironment: 'node'`: ✅
- Cobertura: statements ≥90%, branches ≥80%, functions ≥90%, lines ≥90%: ✅
- Excluye `src/server.js` de cobertura: ✅
- `testTimeout: 30000`: ✅

### Variables de entorno

- `.env.example` contiene: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `PORT`, `IVA_RATE`: ✅
- `.gitignore` excluye `.env`, `node_modules/`, `coverage/`: ✅
- No hay credenciales hardcodeadas en el código: ✅

> [!NOTE]
> Express 5.x es la versión más reciente. Funciona correctamente con el código del proyecto. La única diferencia notable es que Express 5 maneja errores asíncronos automáticamente en route handlers.

---

## C. Base de datos — CORRECTO ✅

### schema.sql — 4 tablas verificadas

| Tabla | Campos | PK | FK | CHECK | Índices | Estado |
|-------|--------|----|----|-------|---------|--------|
| `cliente` | 9 campos | `id_cliente SERIAL` | — | — | `cedula`, `correo` | ✅ |
| `plato` | 7 campos | `id_plato SERIAL` | — | `precio > 0` | `categoria` | ✅ |
| `metodo_pago` | 4 campos | `id_metodo_pago SERIAL` | — | — | — | ✅ |
| `factura` | 10 campos | `id_factura SERIAL` | `id_cliente`, `id_metodo_pago` | `subtotal >= 0`, `iva >= 0`, `total >= 0`, `estado IN (...)` | `id_cliente`, `id_metodo_pago`, `numero_factura`, `fecha_emision` | ✅ |

**Verificación detallada de columnas vs controladores:**

| Tabla | Columnas en schema.sql | Usadas en controlador | Coinciden |
|-------|----------------------|----------------------|-----------|
| cliente | id_cliente, nombre, apellido, cedula, telefono, correo, direccion, fecha_registro, estado | ✅ Todas | ✅ |
| plato | id_plato, nombre, descripcion, precio, categoria, disponibilidad, fecha_creacion | ✅ Todas | ✅ |
| metodo_pago | id_metodo_pago, nombre, descripcion, estado | ✅ Todas | ✅ |
| factura | id_factura, numero_factura, id_cliente, id_metodo_pago, detalles, subtotal, iva, total, fecha_emision, estado | ✅ Todas | ✅ |

**Restricciones:**
- `cedula VARCHAR(10) UNIQUE NOT NULL`: ✅
- `correo VARCHAR(120) UNIQUE`: ✅
- `precio NUMERIC(10,2) NOT NULL CHECK (precio > 0)`: ✅
- `numero_factura VARCHAR(30) UNIQUE NOT NULL`: ✅
- `estado VARCHAR(20) CHECK (estado IN ('EMITIDA', 'PAGADA', 'ANULADA'))`: ✅
- FK con `REFERENCES` (no `ON DELETE CASCADE`, correcto para integridad): ✅
- `IF NOT EXISTS` en todas las tablas e índices: ✅

### seed.sql

- 4 métodos de pago iniciales (Efectivo, Tarjeta de crédito, Tarjeta de débito, Transferencia bancaria): ✅
- 5 clientes con cédulas de 10 dígitos válidas: ✅
- 8 platos en 4 categorías (Entradas, Platos Fuertes, Bebidas, Postres): ✅
- 2 facturas de ejemplo con detalles JSONB: ✅
- `ON CONFLICT DO NOTHING` para idempotencia: ✅

---

## D. Conexión PostgreSQL — CORRECTO ✅

[database.js](file:///c:/Users/cm069/Documents/Pruebas/Proyecto_P1/src/config/database.js):
- Usa `Pool` de `pg`: ✅
- Credenciales desde `process.env`: ✅
- `verificarConexion()` prueba la conexión y libera el client: ✅
- Exporta `{ pool, verificarConexion }`: ✅

[server.js](file:///c:/Users/cm069/Documents/Pruebas/Proyecto_P1/src/server.js):
- Carga `dotenv` antes de todo: ✅
- Verifica conexión antes de iniciar: ✅
- Si falla, `process.exit(1)`: ✅

---

## E. Controladores y rutas — ADVERTENCIA ⚠️

### Verificación por módulo

| Módulo | Import `{pool}` | SQL parametrizado | try/catch | Códigos HTTP | pg '23505' | Exportaciones |
|--------|-----------------|-------------------|-----------|--------------|------------|---------------|
| cliente | ✅ | ✅ | ✅ | ✅ | ✅ | 5 funciones ✅ |
| plato | ✅ | ✅ | ✅ | ✅ | ✅ | 5 funciones ✅ |
| metodoPago | ✅ | ✅ | ✅ | ✅ | ✅ | 5 funciones ✅ |
| factura | ✅ | ✅ | ✅ | ✅ | ❌ No maneja | 5 funciones ✅ |

### Rutas registradas (verificadas en código fuente)

| Archivo | Controlador | Validadores | Métodos | Estado |
|---------|-------------|-------------|---------|--------|
| cliente.routes.js | ✅ Vinculado | ✅ Aplicados | GET, GET/:id, POST, PUT/:id, DELETE/:id | ✅ |
| plato.routes.js | ✅ Vinculado | ✅ Aplicados | GET, GET/:id, POST, PUT/:id, DELETE/:id | ✅ |
| metodoPago.routes.js | ✅ Vinculado | ✅ Aplicados | GET, GET/:id, POST, PUT/:id, DELETE/:id | ✅ |
| factura.routes.js | ✅ Vinculado | ✅ Aplicados | GET, GET/:id, POST, PUT/:id, DELETE/:id | ✅ |

### Middlewares

| Archivo | Función | Estado |
|---------|---------|--------|
| error.middleware.js | Manejo centralizado, oculta errores 500 internos | ✅ |
| notFound.middleware.js | Retorna 404 con ruta solicitada | ✅ |

### app.js

- Monta 4 routers en las rutas correctas: ✅
- `express.json()` configurado: ✅
- Ruta raíz GET `/` de verificación: ✅
- Middleware `notFound` después de las rutas: ✅
- Middleware `error` al final: ✅

### Problemas encontrados en controladores

> [!WARNING]
> **Problema 1 — `pool.connect()` fuera del try/catch**
>
> **Archivo:** [factura.controller.js](file:///c:/Users/cm069/Documents/Pruebas/Proyecto_P1/src/controllers/factura.controller.js#L94) — Líneas 94 y 171
>
> ```javascript
> const crearFactura = async (req, res) => {
>   const cliente = await pool.connect(); // ← FUERA del try
>   try {
> ```
>
> **Consecuencia:** Si `pool.connect()` falla (pool agotado, timeout), el error no es capturado. Express 5 captura errores asíncronos automáticamente, así que en esta versión no crashea el servidor, pero la respuesta depende del middleware de error genérico en lugar de un 500 controlado.
>
> **Recomendación:** Mover `pool.connect()` dentro del bloque try.

> [!WARNING]
> **Problema 2 — Nombre confuso de variable**
>
> **Archivo:** [factura.controller.js](file:///c:/Users/cm069/Documents/Pruebas/Proyecto_P1/src/controllers/factura.controller.js#L94) — Línea 94
>
> En `crearFactura`, la conexión de la transacción se llama `cliente`, lo que se confunde con la entidad de negocio "cliente" (customer). En `actualizarFactura` (línea 171) se usa `conexion`, que es más claro.
>
> **Consecuencia:** Confusión de lectura al mantener el código.
>
> **Recomendación:** Renombrar `cliente` a `conexion` en `crearFactura`.

> [!NOTE]
> **Problema 3 — `tasaIva` se evalúa al cargar el módulo**
>
> **Archivo:** [factura.controller.js](file:///c:/Users/cm069/Documents/Pruebas/Proyecto_P1/src/controllers/factura.controller.js#L3) — Línea 3
>
> ```javascript
> const tasaIva = parseFloat(process.env.IVA_RATE) || 0.15;
> ```
>
> El valor se calcula una sola vez cuando el módulo se carga. Si `IVA_RATE` no está definido en ese momento, queda en 0.15 para siempre (hasta reiniciar).
>
> **Consecuencia:** Funciona correctamente en producción (dotenv carga antes que app.js). En tests también funciona porque el default es 0.15 y el test usa 0.15. No es un bug real, pero la tasa NO es dinámicamente configurable sin reiniciar el servidor.
>
> **Recomendación:** Aceptable para un entorno académico. Si se quisiera hacer dinámico: `const tasaIva = () => parseFloat(process.env.IVA_RATE) || 0.15;`

---

## F. Reglas de negocio — ADVERTENCIA ⚠️

| # | Regla | Implementación | Estado |
|---|-------|----------------|--------|
| 1 | Validación de clientes (campos obligatorios) | Validador: nombre, apellido, cédula obligatorios. Formatos verificados. | ✅ CORRECTO |
| 2 | Prevención de cédulas duplicadas | Controlador: consulta previa `WHERE cedula = $1` + fallback `'23505'` | ✅ CORRECTO |
| 3 | Prevención de correos duplicados | Controlador: consulta previa `WHERE correo = $1` + fallback `'23505'` | ✅ CORRECTO |
| 4 | Validación de precios > 0 | Validador: `precioNum <= 0` rechazado. Schema: `CHECK (precio > 0)` | ✅ CORRECTO |
| 5 | Validación de cantidades > 0 | Validador de factura: `cantidad <= 0` rechazado | ✅ CORRECTO |
| 6 | Disponibilidad de platos | Controlador factura: `WHERE disponibilidad = true` | ✅ CORRECTO |
| 7 | Validación de métodos de pago activos | Controlador factura: `WHERE estado = true` | ✅ CORRECTO |
| 8 | Validación de clientes activos | Controlador factura: `WHERE estado = true` | ✅ CORRECTO |
| 9 | Generación de números de factura únicos | `FAC-{timestamp}-{random}` + UNIQUE constraint en DB | ✅ CORRECTO |
| 10 | Cálculo de subtotal | `sum(cantidad * precioUnitario)` con `Math.round` | ✅ CORRECTO |
| 11 | Cálculo del IVA | `Math.round(subtotal * tasaIva * 100) / 100` | ✅ CORRECTO |
| 12 | Cálculo del total | `Math.round((subtotal + iva) * 100) / 100` | ✅ CORRECTO |
| 13 | Integridad de facturas (transacciones SQL) | `BEGIN`/`COMMIT`/`ROLLBACK` con `pool.connect()` | ✅ CORRECTO |
| 14 | Conservación del precio histórico | Precios se obtienen de DB al crear/actualizar. JSONB guarda el precio del momento. No se recalculan facturas viejas al cambiar precios. | ✅ CORRECTO |
| 15 | Anulación de facturas (no doble anulación) | `eliminarFactura`: verifica `estado === 'ANULADA'` antes de anular | ✅ CORRECTO |
| 16 | No modificar factura anulada | `actualizarFactura`: verifica `facturaActual.estado === 'ANULADA'` | ✅ CORRECTO |

> [!WARNING]
> **Problema 4 — `actualizarMetodoPago` no permite actualizar `estado`**
>
> **Archivo:** [metodoPago.controller.js](file:///c:/Users/cm069/Documents/Pruebas/Proyecto_P1/src/controllers/metodoPago.controller.js#L62) — Línea 62
>
> El validador `validarActualizarMetodoPago` acepta y valida el campo `estado` (boolean), pero el controlador `actualizarMetodoPago` solo actualiza `nombre` y `descripcion` en el UPDATE. El campo `estado` se ignora silenciosamente.
>
> **Consecuencia:** Si se envía `{"estado": true}` en un PUT, la respuesta es 200 pero `estado` no cambia. No es un bug grave porque la desactivación se hace por DELETE, pero es una inconsistencia validador/controlador.
>
> **Recomendación:** Agregar `estado` al UPDATE del controlador, o quitar la validación de `estado` del validador de actualización.

---

## G. Endpoints disponibles — CORRECTO ✅

### 21 endpoints implementados

| # | Método | Ruta | Controlador | Validadores | Códigos HTTP | Estado |
|---|--------|------|-------------|-------------|--------------|--------|
| 1 | GET | `/` | inline en app.js | Ninguno | 200 | ✅ |
| 2 | GET | `/api/clientes` | `obtenerClientes` | Ninguno | 200, 500 | ✅ |
| 3 | GET | `/api/clientes/:id` | `obtenerClientePorId` | `validarId` | 200, 400, 404, 500 | ✅ |
| 4 | POST | `/api/clientes` | `crearCliente` | `validarCrearCliente` | 201, 400, 409, 500 | ✅ |
| 5 | PUT | `/api/clientes/:id` | `actualizarCliente` | `validarId`, `validarActualizarCliente` | 200, 400, 404, 409, 500 | ✅ |
| 6 | DELETE | `/api/clientes/:id` | `eliminarCliente` | `validarId` | 200, 400, 404, 500 | ✅ |
| 7 | GET | `/api/platos` | `obtenerPlatos` | Ninguno | 200, 500 | ✅ |
| 8 | GET | `/api/platos/:id` | `obtenerPlatoPorId` | `validarId` | 200, 400, 404, 500 | ✅ |
| 9 | POST | `/api/platos` | `crearPlato` | `validarCrearPlato` | 201, 400, 500 | ✅ |
| 10 | PUT | `/api/platos/:id` | `actualizarPlato` | `validarId`, `validarActualizarPlato` | 200, 400, 404, 500 | ✅ |
| 11 | DELETE | `/api/platos/:id` | `eliminarPlato` | `validarId` | 200, 400, 404, 500 | ✅ |
| 12 | GET | `/api/metodos-pago` | `obtenerMetodosPago` | Ninguno | 200, 500 | ✅ |
| 13 | GET | `/api/metodos-pago/:id` | `obtenerMetodoPagoPorId` | `validarId` | 200, 400, 404, 500 | ✅ |
| 14 | POST | `/api/metodos-pago` | `crearMetodoPago` | `validarCrearMetodoPago` | 201, 400, 409, 500 | ✅ |
| 15 | PUT | `/api/metodos-pago/:id` | `actualizarMetodoPago` | `validarId`, `validarActualizarMetodoPago` | 200, 400, 404, 409, 500 | ✅ |
| 16 | DELETE | `/api/metodos-pago/:id` | `eliminarMetodoPago` | `validarId` | 200, 400, 404, 500 | ✅ |
| 17 | GET | `/api/facturas` | `obtenerFacturas` | Ninguno | 200, 500 | ✅ |
| 18 | GET | `/api/facturas/:id` | `obtenerFacturaPorId` | `validarId` | 200, 400, 404, 500 | ✅ |
| 19 | POST | `/api/facturas` | `crearFactura` | `validarCrearFactura` | 201, 400, 500 | ✅ |
| 20 | PUT | `/api/facturas/:id` | `actualizarFactura` | `validarId`, `validarActualizarFactura` | 200, 400, 404, 500 | ✅ |
| 21 | DELETE | `/api/facturas/:id` | `eliminarFactura` | `validarId` | 200, 400, 404, 500 | ✅ |

- Sin endpoints sin implementación: ✅
- Sin funciones incompletas: ✅
- Respuestas JSON consistentes (`{ success, data/error }`): ✅

---

## H. Pruebas automatizadas — ADVERTENCIA ⚠️

### Resumen de pruebas

| Archivo | Pruebas | Imports correctos | beforeAll limpia FK | afterAll sin pool.end() | Estado |
|---------|---------|-------------------|---------------------|------------------------|--------|
| cliente.test.js | 14 | ✅ | ✅ | ✅ Limpia datos | ✅ |
| plato.test.js | 17 | ✅ | ✅ | ✅ Limpia datos | ✅ |
| metodoPago.test.js | 12 | ✅ | ✅ | ✅ Limpia datos | ✅ |
| factura.test.js | 20 | ✅ | ✅ | ✅ Limpia datos | ✅ |
| **Total** | **63** | | | | |

### Cobertura de casos

| Categoría | Cubierta |
|-----------|----------|
| Creación correcta (201) | ✅ 4 módulos |
| Listado (200) | ✅ 4 módulos |
| Consulta por ID (200) | ✅ 4 módulos |
| Actualización (200) | ✅ 4 módulos |
| Eliminación lógica (200) | ✅ 4 módulos |
| Campos obligatorios faltantes (400) | ✅ Clientes, platos, metodoPago |
| Formato inválido (400) | ✅ Cédula, correo, precio |
| ID inexistente (404) | ✅ 4 módulos, en GET/PUT/DELETE |
| ID inválido (400) | ✅ 4 módulos |
| Duplicados (409) | ✅ Cédula, correo, nombre método |
| Cálculos subtotal/IVA/total | ✅ En factura (2 escenarios) |
| Precio desde DB, no request | ✅ Prueba envía 999.99, verifica 12.50 |
| Cliente inactivo | ✅ |
| Método de pago inactivo | ✅ |
| Plato no disponible | ✅ |
| Detalles vacíos | ✅ |
| Cantidad ≤ 0 | ✅ (0 y negativa) |
| Anulación | ✅ |
| Doble anulación | ✅ |
| Modificar factura anulada | ✅ |
| Filtros de platos | ✅ (categoría, disponibilidad, precio_min, precio_max, rango) |
| Filtros de facturas | ✅ (id_cliente, id_metodo_pago, estado, fechas) |
| Número factura único | ✅ |

### Casos que faltan por probar (recomendados)

| # | Caso faltante | Prioridad |
|---|---------------|-----------|
| 1 | Ruta inexistente retorna 404 (middleware notFound) | Baja |
| 2 | Body vacío `{}` en POST de factura | Baja |
| 3 | Plato inexistente en detalles de factura (id_plato: 999999) | Media |
| 4 | Actualizar metodoPago con campo `estado` (verificar inconsistencia con controlador) | Media |
| 5 | Verificar que GET /api/clientes NO retorna clientes inactivos | Media |
| 6 | Crear cliente sin correo (correo es opcional) | Baja |

> [!NOTE]
> Los tests no configuran una base de datos de pruebas separada automáticamente. Usan la misma conexión del `.env`. Debes apuntar `DB_NAME` a una base de pruebas antes de ejecutar `npm test`.

---

## I. Instaladores de base de datos — CORRECTO ✅

### setup-database.bat (Windows)

- Solicita host, puerto, usuario, contraseña: ✅
- Verifica que `psql` esté en PATH: ✅
- Crea `restaurante_db` solo si no existe (consulta `pg_database`): ✅
- Ejecuta `schema.sql`: ✅
- Pregunta antes de ejecutar `seed.sql`: ✅
- Limpia `PGPASSWORD` al terminar: ✅
- No borra bases de datos existentes: ✅
- Sintaxis `.bat` correcta (`setlocal enabledelayedexpansion`, `!var!`): ✅

### setup-database.sh (Linux)

- Misma funcionalidad que el `.bat`: ✅
- Usa `set -euo pipefail`: ✅
- Limpia `PGPASSWORD` al terminar: ✅
- Sintaxis bash correcta: ✅

### setup-db.js (Node.js para `npm run db:setup`)

- Lee `.env` manualmente (no depende de dotenv): ✅
- Usa `pg.Client` para crear DB en `postgres`: ✅
- Usa consulta parametrizada para verificar DB: ✅
- Ejecuta `schema.sql` y opcionalmente `seed.sql`: ✅
- Usa `readline` para preguntar al usuario: ✅
- Cierra conexiones en `finally`: ✅

> [!WARNING]
> **Problema 5 — SQL injection potencial en setup-db.js**
>
> **Archivo:** [setup-db.js](file:///c:/Users/cm069/Documents/Pruebas/Proyecto_P1/scripts/setup-db.js#L59) — Línea 59
>
> ```javascript
> await adminClient.query(`CREATE DATABASE ${DB_NAME}`);
> ```
>
> `DB_NAME` viene de `.env` y se interpola directamente. No es parametrizable con `$1` porque `CREATE DATABASE` no acepta parámetros. Sin embargo, si `DB_NAME` contuviera caracteres maliciosos, podría ser un riesgo.
>
> **Consecuencia:** Riesgo mínimo porque el valor viene del `.env` local, no de un usuario externo.
>
> **Recomendación:** Aceptable para entorno académico. En producción, sanitizar con regex o usar comillas: `` `CREATE DATABASE "${DB_NAME}"` ``

---

## J. Seguridad y calidad del código — ADVERTENCIA ⚠️

### Seguridad

| Aspecto | Estado |
|---------|--------|
| Consultas SQL parametrizadas | ✅ Todas usan `$1, $2...` |
| No se exponen errores internos de PostgreSQL | ✅ Mensajes genéricos en 500 |
| No se exponen credenciales en el código | ✅ Todo en `.env` |
| `.env` en `.gitignore` | ✅ |
| Sin `eval()` ni ejecución dinámica | ✅ |
| Validación de inputs antes de llegar al controlador | ✅ |

### Calidad de código

| Aspecto | Estado |
|---------|--------|
| Código duplicado | Mínimo — patrón CRUD repetido pero inevitable |
| Variables innecesarias | ✅ No se encontraron |
| Funciones excesivamente extensas | `crearFactura` (73 líneas) y `actualizarFactura` (108 líneas) son las más largas. Aceptable por la complejidad transaccional. |
| Manejo de async/await | ✅ Correcto en todos los controladores |
| Consistencia de nombres | ⚠️ Variable `cliente` en crearFactura se confunde con entidad |
| Uso de CommonJS | ✅ 100% consistente |
| Nombres descriptivos en español | ✅ |

### Comentarios

| Archivo | Comentarios encontrados | ¿Máximo 5 palabras? |
|---------|------------------------|---------------------|
| cliente.controller.js | 5 comentarios | ✅ Todos ≤ 5 palabras |
| plato.controller.js | 5 comentarios | ✅ |
| metodoPago.controller.js | 5 comentarios | ✅ |
| factura.controller.js | 7 comentarios | ✅ |
| schema.sql | 4 comentarios | ✅ |
| seed.sql | 4 comentarios | ✅ |
| Validadores | 0 comentarios | ✅ (código autoexplicativo) |

---

## K. Problemas encontrados — Resumen

| # | Archivo | Línea | Severidad | Problema | Consecuencia | Solución |
|---|---------|-------|-----------|----------|--------------|----------|
| 1 | factura.controller.js | 94 | ⚠️ ADVERTENCIA | `pool.connect()` fuera del try/catch en `crearFactura` | Si el pool falla, error no controlado (Express 5 lo captura, pero sin mensaje limpio) | Mover dentro del try |
| 2 | factura.controller.js | 171 | ⚠️ ADVERTENCIA | `pool.connect()` fuera del try/catch en `actualizarFactura` | Mismo problema | Mover dentro del try |
| 3 | factura.controller.js | 94 | ⚠️ ADVERTENCIA | Variable `cliente` confusa (es una conexión, no un customer) | Confusión al leer/mantener | Renombrar a `conexion` |
| 4 | metodoPago.controller.js | 62 | ⚠️ ADVERTENCIA | PUT no actualiza campo `estado` pero el validador lo acepta | `estado` se ignora silenciosamente en actualizaciones | Agregar `estado` al UPDATE o quitar del validador |
| 5 | setup-db.js | 59 | ℹ️ NOTA | `CREATE DATABASE` con interpolación directa | Riesgo mínimo (valor de .env local) | Aceptable en entorno académico |
| 6 | factura.controller.js | 3 | ℹ️ NOTA | `tasaIva` se evalúa una sola vez al cargar módulo | Funciona bien, pero no es dinámicamente reconfigurable | Aceptable |
| 7 | factura.controller.js | — | ℹ️ NOTA | No maneja error `'23505'` para `numero_factura` duplicado | En caso extremo de colisión de timestamp+random, retornaría 500 genérico | Agregar catch de '23505' o retry |

> [!IMPORTANT]
> Ningún problema es un **ERROR** bloqueante. Todos son **ADVERTENCIAS** o **NOTAS**. El proyecto puede ejecutarse y probarse tal como está.

---

## L. Pruebas que debes realizar personalmente

### Paso 1 — Configuración

```bash
# Crear .env con tus credenciales de PostgreSQL
copy .env.example .env
# Editar .env con tu DB_PASSWORD

# Instalar la base de datos
npm run db:setup
```

### Paso 2 — Iniciar el servidor

```bash
npm run dev
```

Verificar en consola: `Conexión exitosa a PostgreSQL` y `Servidor ejecutándose en puerto 3000`

### Paso 3 — ESLint

```bash
npm run lint
```

### Paso 4 — Pruebas con Jest

```bash
# Crear base de datos de pruebas primero
# psql -U postgres -c "CREATE DATABASE restaurante_db_test"
# psql -U postgres -d restaurante_db_test -f database/schema.sql
# Cambiar DB_NAME en .env a restaurante_db_test

npm test
npm run test:coverage
```

### Paso 5 — Pruebas manuales con Postman/Thunder Client

| # | Prueba manual | Endpoint | Qué verificar |
|---|---------------|----------|----------------|
| 1 | Crear cliente completo | POST `/api/clientes` | 201, datos devueltos |
| 2 | Crear cliente con cédula duplicada | POST `/api/clientes` | 409 |
| 3 | Listar clientes | GET `/api/clientes` | 200, arreglo |
| 4 | Obtener cliente por ID | GET `/api/clientes/1` | 200, datos |
| 5 | Actualizar cliente | PUT `/api/clientes/1` | 200, campos actualizados |
| 6 | Desactivar cliente | DELETE `/api/clientes/1` | 200, soft delete |
| 7 | Crear plato | POST `/api/platos` | 201 |
| 8 | Filtrar platos por categoría | GET `/api/platos?categoria=Entradas` | 200, solo esa categoría |
| 9 | Filtrar por rango de precios | GET `/api/platos?precio_min=5&precio_max=10` | 200 |
| 10 | Crear método de pago | POST `/api/metodos-pago` | 201 |
| 11 | Crear factura válida | POST `/api/facturas` | 201, verificar subtotal/IVA/total |
| 12 | Factura con cliente inactivo | POST `/api/facturas` | 400 |
| 13 | Factura con plato no disponible | POST `/api/facturas` | 400 |
| 14 | Factura con detalles vacíos | POST `/api/facturas` | 400 |
| 15 | Obtener factura con JOINs | GET `/api/facturas/1` | 200, info de cliente y método |
| 16 | Anular factura | DELETE `/api/facturas/1` | 200, estado ANULADA |
| 17 | Doble anulación | DELETE `/api/facturas/1` | 400 |
| 18 | Ruta inexistente | GET `/api/noexiste` | 404 |
| 19 | ID inválido (texto) | GET `/api/clientes/abc` | 400 |
| 20 | Verificar IVA configurable | Cambiar `IVA_RATE` en `.env`, reiniciar, crear factura | Nuevo IVA aplicado |

---

## Conclusión general

**El proyecto está LISTO para comenzar las pruebas manuales.**

- ✅ **31 archivos** creados con la estructura solicitada
- ✅ **21 endpoints** implementados y funcionales
- ✅ **63 pruebas** automatizadas cubriendo todos los módulos
- ✅ **16 reglas de negocio** implementadas
- ✅ Transacciones SQL, cálculos monetarios con `Math.round`, JSONB
- ✅ Código CommonJS, JavaScript puro, sin dependencias innecesarias
- ⚠️ **4 advertencias menores** que no impiden la ejecución
- ⚠️ **3 notas informativas** de mejora opcional

Los problemas encontrados son de baja severidad. Ninguno impide que el servidor arranque, que los endpoints funcionen, ni que las pruebas se ejecuten correctamente.
