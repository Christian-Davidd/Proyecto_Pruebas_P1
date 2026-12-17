const path = require('node:path');
const { Client } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

// Abre una conexión puntual a PostgreSQL para eliminar en afterAll solo los registros de prueba creados por Playwright,
// evitando borrar los datos existentes del usuario o de seed.sql.
async function ejecutarLimpieza(fn) {
  const client = new Client({
    host: process.env.DB_HOST,
    port: Number.parseInt(process.env.DB_PORT || '5432', 10),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  });
  await client.connect();
  try {
    await fn(client);
  } finally {
    await client.end();
  }
}

module.exports = { ejecutarLimpieza };
