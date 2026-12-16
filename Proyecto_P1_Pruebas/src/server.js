require('dotenv').config();
const app = require('./app');
const { verificarConexion } = require('./config/database');

const PORT = process.env.PORT || 3000;

const iniciar = async () => {
  const conectado = await verificarConexion();
  if (!conectado) {
    console.error('No se pudo conectar a PostgreSQL. Servidor no iniciado.');
    process.exit(1);
  }
  const panel = await require('./panel')(app);
  panel.listen(PORT, () => {
    console.log(`Restaurante en http://localhost:${PORT}`);
  });
};

iniciar().catch((error) => {
  console.error('Error al iniciar el servidor:', error.message);
  process.exit(1);
});
