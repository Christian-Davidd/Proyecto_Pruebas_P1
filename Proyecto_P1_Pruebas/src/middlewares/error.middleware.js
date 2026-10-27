const manejarError = (err, req, res, next) => {
  const estado = err.statusCode || 500;
  const mensaje = err.message || 'Error interno del servidor';

  if (estado === 500) {
    console.error('Error interno:', err);
  }

  res.status(estado).json({
    success: false,
    error: estado === 500 ? 'Error interno del servidor' : mensaje
  });
};

module.exports = manejarError;
