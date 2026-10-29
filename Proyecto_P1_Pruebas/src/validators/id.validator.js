const validarId = (req, res, next) => {
  const id = Number.parseInt(req.params.id);
  if (Number.isNaN(id) || id <= 0) {
    return res.status(400).json({ success: false, error: 'El ID debe ser un número entero positivo' });
  }
  req.params.id = id;
  next();
};

module.exports = validarId;
