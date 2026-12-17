-- Schema: restaurante_db

CREATE TABLE IF NOT EXISTS usuario (
  usuario VARCHAR(100) PRIMARY KEY,
  sal BYTEA NOT NULL CHECK (octet_length(sal) = 16),
  contrasena_hash BYTEA NOT NULL CHECK (octet_length(contrasena_hash) = 32)
);

-- Cuenta de demostración con un hash scrypt (N=32768, r=8, p=3).
INSERT INTO usuario (usuario, sal, contrasena_hash)
VALUES (
  'admin',
  decode('9f917ed8f51a5a88a430e14bdca5898c', 'hex'),
  decode('a79defa64cf9a37a1cd26d30f32d389b0c4f453e2b828f1e769257a1676ce4ec', 'hex')
)
ON CONFLICT (usuario) DO NOTHING;

CREATE TABLE IF NOT EXISTS cliente (
  id_cliente SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  apellido VARCHAR(100) NOT NULL,
  cedula VARCHAR(10) UNIQUE NOT NULL,
  telefono VARCHAR(15),
  correo VARCHAR(120) UNIQUE,
  direccion VARCHAR(200),
  fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  estado BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS plato (
  id_plato SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  descripcion TEXT,
  precio NUMERIC(10,2) NOT NULL CHECK (precio > 0),
  categoria VARCHAR(50) NOT NULL,
  disponibilidad BOOLEAN DEFAULT TRUE,
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS metodo_pago (
  id_metodo_pago SERIAL PRIMARY KEY,
  nombre VARCHAR(50) UNIQUE NOT NULL,
  descripcion VARCHAR(200),
  estado BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS factura (
  id_factura SERIAL PRIMARY KEY,
  numero_factura VARCHAR(30) UNIQUE NOT NULL,
  id_cliente INTEGER NOT NULL REFERENCES cliente(id_cliente),
  id_metodo_pago INTEGER NOT NULL REFERENCES metodo_pago(id_metodo_pago),
  detalles JSONB NOT NULL,
  subtotal NUMERIC(10,2) NOT NULL CHECK (subtotal >= 0),
  iva NUMERIC(10,2) NOT NULL CHECK (iva >= 0),
  total NUMERIC(10,2) NOT NULL CHECK (total >= 0),
  fecha_emision TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  estado VARCHAR(20) DEFAULT 'EMITIDA' CHECK (estado IN ('EMITIDA', 'PAGADA', 'ANULADA'))
);

-- Indexes: foreign keys
CREATE INDEX IF NOT EXISTS idx_factura_cliente ON factura(id_cliente);
CREATE INDEX IF NOT EXISTS idx_factura_metodo_pago ON factura(id_metodo_pago);

-- Indexes: búsqueda frecuente
CREATE INDEX IF NOT EXISTS idx_cliente_cedula ON cliente(cedula);
CREATE INDEX IF NOT EXISTS idx_cliente_correo ON cliente(correo);
CREATE INDEX IF NOT EXISTS idx_factura_numero ON factura(numero_factura);
CREATE INDEX IF NOT EXISTS idx_plato_categoria ON plato(categoria);
CREATE INDEX IF NOT EXISTS idx_factura_fecha ON factura(fecha_emision);
