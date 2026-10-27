const rutaNoEncontrada = (req, res) => {
  res.status(404).json({
    success: false,
    error: `Ruta ${req.method} ${req.originalUrl} no encontrada`
  });
};

module.exports = rutaNoEncontrada;
