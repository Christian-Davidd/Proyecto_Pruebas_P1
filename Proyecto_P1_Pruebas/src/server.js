require('dotenv').config();
const app = require('./app');
const { verificarConexion } = require('./config/database');

async function iniciar() {
  if (!await verificarConexion()) {
    throw new Error('No se pudo conectar a PostgreSQL. Servidor no iniciado.');
  }
  const panel = await require('./panel')(app);
  const puerto = process.env.PORT || 3000;
  return panel.listen(puerto, () => {
    console.log(`Restaurante en http://localhost:${puerto}`);
  });
}

async function ejecutar() {
  try {
    return await iniciar();
  } catch (error) {
    console.error('Error al iniciar el servidor:', error.message);
    process.exit(1);
  }
}

if (require.main === module) ejecutar();

module.exports = { ejecutar };
