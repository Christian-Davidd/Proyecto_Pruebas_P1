# Restaurant API

Sistema de administración de restaurante mediante API REST.

## Tecnologías

- JavaScript (CommonJS)
- Node.js
- Express
- PostgreSQL
- pg (node-postgres)
- Jest + Supertest
- ESLint
- dotenv

## Requisitos previos

- Node.js v18 o superior
- PostgreSQL v14 o superior instalado y en ejecución
- npm

## Instalación

### 1. Clonar e instalar dependencias

```bash
git clone <url-del-repositorio>
cd restaurant-api
npm install
```

### 2. Configurar variables de entorno

Copiar el archivo de ejemplo y completar los valores:

```bash
cp .env.example .env
```

Editar `.env` con los datos de tu PostgreSQL:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=restaurante_db
DB_USER=postgres
DB_PASSWORD=tu_contraseña
PORT=3000
IVA_RATE=0.15
```

### 3. Configurar la base de datos

**Opción A: Script automático con npm**

```bash
npm run db:setup
```

**Opción B: Script de Windows (.bat)**

```bash
scripts\setup-database.bat
```

**Opción C: Script de Linux (.sh)**

```bash
chmod +x scripts/setup-database.sh
./scripts/setup-database.sh
```

**Opción D: Manual con psql**

```bash
psql -U postgres -c "CREATE DATABASE restaurante_db"
psql -U postgres -d restaurante_db -f database/schema.sql
psql -U postgres -d restaurante_db -f database/seed.sql
```

Los scripts solicitan los datos de conexión, crean la base de datos `restaurante_db`, ejecutan el esquema y opcionalmente insertan datos de ejemplo.

El esquema también crea `public.usuario` con la cuenta de demostración `admin` y guarda el hash scrypt de su contraseña. Para actualizar una base existente, ejecuta `npm run db:setup` y responde **n** cuando el asistente pregunte por los datos de ejemplo. Consulta las [instrucciones de inicio de sesión](../instrucciones.md#inicio-de-sesión).

### 4. Base de datos de pruebas

Para ejecutar las pruebas, crear una base de datos separada:

```bash
psql -U postgres -c "CREATE DATABASE restaurante_db_test"
psql -U postgres -d restaurante_db_test -f database/schema.sql
```

Actualizar el `.env` con `DB_NAME=restaurante_db_test` antes de ejecutar las pruebas, o usar un `.env.test` separado.

## Ejecución

### Servidor en producción

```bash
npm start
```

### Servidor en desarrollo (con nodemon)

```bash
npm run dev
```

### Ejecutar pruebas

```bash
npm test
```

### Pruebas con cobertura

```bash
npm run test:coverage
```

### Ejecutar ESLint

```bash
npm run lint
```

## Estructura del proyecto

```
restaurant-api/
├── src/
│   ├── config/
│   │   └── database.js
│   ├── controllers/
│   │   ├── cliente.controller.js
│   │   ├── plato.controller.js
│   │   ├── factura.controller.js
│   │   └── metodoPago.controller.js
│   ├── routes/
│   │   ├── cliente.routes.js
│   │   ├── plato.routes.js
│   │   ├── factura.routes.js
│   │   └── metodoPago.routes.js
│   ├── middlewares/
│   │   ├── error.middleware.js
│   │   └── notFound.middleware.js
│   ├── validators/
│   │   ├── cliente.validator.js
│   │   ├── plato.validator.js
│   │   ├── factura.validator.js
│   │   └── metodoPago.validator.js
│   ├── app.js
│   └── server.js
├── database/
│   ├── schema.sql
│   └── seed.sql
├── scripts/
│   ├── setup-database.bat
│   ├── setup-database.sh
│   └── setup-db.js
├── test/
│   ├── cliente.test.js
│   ├── plato.test.js
│   ├── factura.test.js
│   └── metodoPago.test.js
├── .env.example
├── .gitignore
├── eslint.config.js
├── jest.config.js
├── package.json
└── README.md
```

## Endpoints

### Raíz

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/` | Verificar que la API está activa |

### Clientes: `/api/clientes`

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/clientes` | Listar todos los clientes activos |
| GET | `/api/clientes/:id` | Obtener un cliente por ID |
| POST | `/api/clientes` | Registrar un nuevo cliente |
| PUT | `/api/clientes/:id` | Actualizar un cliente |
| DELETE | `/api/clientes/:id` | Desactivar un cliente (eliminación lógica) |

### Platos: `/api/platos`

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/platos` | Listar platos (con filtros opcionales) |
| GET | `/api/platos/:id` | Obtener un plato por ID |
| POST | `/api/platos` | Registrar un nuevo plato |
| PUT | `/api/platos/:id` | Actualizar un plato |
| DELETE | `/api/platos/:id` | Desactivar un plato (eliminación lógica) |

**Filtros disponibles en GET `/api/platos`:**

| Parámetro | Ejemplo | Descripción |
|-----------|---------|-------------|
| `categoria` | `?categoria=Entradas` | Filtrar por categoría |
| `disponibilidad` | `?disponibilidad=true` | Filtrar por disponibilidad |
| `precio_min` | `?precio_min=5` | Precio mínimo |
| `precio_max` | `?precio_max=20` | Precio máximo |

### Métodos de pago: `/api/metodos-pago`

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/metodos-pago` | Listar métodos activos |
| GET | `/api/metodos-pago/:id` | Obtener un método por ID |
| POST | `/api/metodos-pago` | Registrar un método de pago |
| PUT | `/api/metodos-pago/:id` | Actualizar un método de pago |
| DELETE | `/api/metodos-pago/:id` | Desactivar un método (eliminación lógica) |

### Facturas: `/api/facturas`

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/facturas` | Listar facturas (con filtros opcionales) |
| GET | `/api/facturas/:id` | Obtener una factura con información completa |
| POST | `/api/facturas` | Generar una nueva factura |
| PUT | `/api/facturas/:id` | Actualizar una factura |
| DELETE | `/api/facturas/:id` | Anular una factura (cambio de estado) |

**Filtros disponibles en GET `/api/facturas`:**

| Parámetro | Ejemplo | Descripción |
|-----------|---------|-------------|
| `id_cliente` | `?id_cliente=1` | Filtrar por cliente |
| `id_metodo_pago` | `?id_metodo_pago=2` | Filtrar por método de pago |
| `estado` | `?estado=EMITIDA` | Filtrar por estado |
| `fecha_inicio` | `?fecha_inicio=2024-01-01` | Fecha desde |
| `fecha_fin` | `?fecha_fin=2024-12-31` | Fecha hasta |

## Ejemplos de solicitudes y respuestas

### Crear cliente

**POST** `/api/clientes`

```json
{
  "nombre": "Juan",
  "apellido": "Pérez",
  "cedula": "1712345678",
  "telefono": "0991234567",
  "correo": "juan.perez@email.com",
  "direccion": "Av. Amazonas N34-56, Quito"
}
```

**Respuesta 201:**

```json
{
  "success": true,
  "data": {
    "id_cliente": 1,
    "nombre": "Juan",
    "apellido": "Pérez",
    "cedula": "1712345678",
    "telefono": "0991234567",
    "correo": "juan.perez@email.com",
    "direccion": "Av. Amazonas N34-56, Quito",
    "fecha_registro": "2024-10-26T00:00:00.000Z",
    "estado": true
  }
}
```

### Crear plato

**POST** `/api/platos`

```json
{
  "nombre": "Ceviche de camarón",
  "descripcion": "Ceviche fresco con camarones, limón y cebolla",
  "precio": 8.50,
  "categoria": "Entradas"
}
```

**Respuesta 201:**

```json
{
  "success": true,
  "data": {
    "id_plato": 1,
    "nombre": "Ceviche de camarón",
    "descripcion": "Ceviche fresco con camarones, limón y cebolla",
    "precio": "8.50",
    "categoria": "Entradas",
    "disponibilidad": true,
    "fecha_creacion": "2024-10-26T00:00:00.000Z"
  }
}
```

### Crear método de pago

**POST** `/api/metodos-pago`

```json
{
  "nombre": "Efectivo",
  "descripcion": "Pago en efectivo"
}
```

**Respuesta 201:**

```json
{
  "success": true,
  "data": {
    "id_metodo_pago": 1,
    "nombre": "Efectivo",
    "descripcion": "Pago en efectivo",
    "estado": true
  }
}
```

### Generar factura

**POST** `/api/facturas`

```json
{
  "id_cliente": 1,
  "id_metodo_pago": 1,
  "detalles": [
    { "id_plato": 1, "cantidad": 2 },
    { "id_plato": 2, "cantidad": 1 }
  ]
}
```

**Respuesta 201:**

```json
{
  "success": true,
  "data": {
    "id_factura": 1,
    "numero_factura": "FAC-1698300000000-A1B2C3",
    "id_cliente": 1,
    "id_metodo_pago": 1,
    "detalles": [
      {
        "id_plato": 1,
        "nombre": "Ceviche de camarón",
        "cantidad": 2,
        "precio_unitario": 8.50
      },
      {
        "id_plato": 2,
        "nombre": "Jugo de naranja",
        "cantidad": 1,
        "precio_unitario": 2.50
      }
    ],
    "subtotal": "19.50",
    "iva": "2.93",
    "total": "22.43",
    "fecha_emision": "2024-10-26T00:00:00.000Z",
    "estado": "EMITIDA"
  }
}
```

### Actualizar cliente

**PUT** `/api/clientes/1`

```json
{
  "nombre": "Juan Carlos",
  "telefono": "0997654321"
}
```

**Respuesta 200:**

```json
{
  "success": true,
  "data": {
    "id_cliente": 1,
    "nombre": "Juan Carlos",
    "apellido": "Pérez",
    "cedula": "1712345678",
    "telefono": "0997654321",
    "correo": "juan.perez@email.com",
    "direccion": "Av. Amazonas N34-56, Quito",
    "fecha_registro": "2024-10-26T00:00:00.000Z",
    "estado": true
  }
}
```

### Eliminar cliente (desactivar)

**DELETE** `/api/clientes/1`

**Respuesta 200:**

```json
{
  "success": true,
  "data": {
    "mensaje": "Cliente eliminado correctamente"
  }
}
```

### Anular factura

**DELETE** `/api/facturas/1`

**Respuesta 200:**

```json
{
  "success": true,
  "data": {
    "id_factura": 1,
    "numero_factura": "FAC-1698300000000-A1B2C3",
    "estado": "ANULADA"
  }
}
```

## Códigos de error

| Código | Significado | Ejemplo |
|--------|-------------|---------|
| 200 | Operación exitosa | Registro actualizado |
| 201 | Registro creado | Nuevo cliente registrado |
| 400 | Datos inválidos | Cédula con formato incorrecto |
| 404 | Recurso no encontrado | Cliente con ID inexistente |
| 409 | Conflicto/Duplicidad | Cédula ya registrada |
| 500 | Error interno | Fallo de conexión con PostgreSQL |

**Formato de error:**

```json
{
  "success": false,
  "error": "Mensaje descriptivo del error"
}
```

## Reglas de negocio

1. No se permiten cédulas duplicadas (10 dígitos numéricos).
2. No se permiten correos duplicados.
3. Los precios deben ser mayores que cero.
4. No se generan facturas para clientes inexistentes o inactivos.
5. No se utilizan métodos de pago inactivos.
6. No se facturan platos inexistentes o no disponibles.
7. Las cantidades deben ser mayores que cero.
8. El subtotal, IVA y total se calculan automáticamente en el backend.
9. Los números de factura son únicos y se generan automáticamente.
10. No se permiten facturas con detalles vacíos.
11. Los precios se obtienen de la base de datos, no del request.
12. Se utilizan transacciones SQL para facturas.
13. No se permite anular una factura dos veces.
14. La tasa de IVA es configurable mediante `IVA_RATE` en `.env`.
15. Las eliminaciones son lógicas (soft delete).
