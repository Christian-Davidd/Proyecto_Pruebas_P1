const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

// Load .env manually
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8')
    .split('\n')
    .filter(line => line.trim() && !line.startsWith('#'))
    .forEach(line => {
      const [key, ...vals] = line.split('=');
      process.env[key.trim()] = vals.join('=').trim();
    });
}

const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  port: Number.parseInt(process.env.DB_PORT || '5432', 10),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
};

const DB_NAME = process.env.DB_NAME || 'restaurante_db';
const DB_DIR = path.join(__dirname, '..', 'database');

// Prompt helper
function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => {
    rl.question(question, answer => {
      rl.close();
      resolve(answer.trim().toLowerCase());
    });
  });
}

// Run SQL file
async function runSQLFile(client, filePath) {
  const sql = fs.readFileSync(filePath, 'utf8');
  await client.query(sql);
}

async function main() {
  console.log('========================================');
  console.log('  Configuración de restaurante_db');
  console.log('========================================\n');

  // Create DB if needed
  const adminClient = new Client({ ...DB_CONFIG, database: 'postgres' });
  try {
    await adminClient.connect();
    const res = await adminClient.query(
      'SELECT 1 FROM pg_database WHERE datname = $1', [DB_NAME]
    );
    if (res.rowCount === 0) {
      console.log('[INFO] Creando base de datos...');
      await adminClient.query(`CREATE DATABASE ${DB_NAME}`);
      console.log('[OK] Base de datos creada.');
    } else {
      console.log('[OK] Base de datos ya existe.');
    }
  } catch (err) {
    console.error('[ERROR] Conexión fallida:', err.message);
    process.exit(1);
  } finally {
    await adminClient.end();
  }

  // Run schema
  const dbClient = new Client({ ...DB_CONFIG, database: DB_NAME });
  try {
    await dbClient.connect();
    console.log('[INFO] Ejecutando schema.sql...');
    await runSQLFile(dbClient, path.join(DB_DIR, 'schema.sql'));
    console.log('[OK] Schema aplicado correctamente.\n');

    // Ask for seed
    const answer = await ask('¿Insertar datos de ejemplo? (s/n) [n]: ');
    if (answer === 's') {
      console.log('[INFO] Ejecutando seed.sql...');
      await runSQLFile(dbClient, path.join(DB_DIR, 'seed.sql'));
      console.log('[OK] Datos de ejemplo insertados.');
    } else {
      console.log('[INFO] Seed omitido.');
    }

    console.log('\n========================================');
    console.log('  Configuración completada');
    console.log('========================================');
  } catch (err) {
    console.error('[ERROR]', err.message);
    process.exit(1);
  } finally {
    await dbClient.end();
  }
}

main().catch((error) => {
  console.error('[ERROR]', error.message);
  process.exit(1);
});
