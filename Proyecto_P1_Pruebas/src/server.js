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
  app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en puerto ${PORT}`);
  });
};

iniciar();
