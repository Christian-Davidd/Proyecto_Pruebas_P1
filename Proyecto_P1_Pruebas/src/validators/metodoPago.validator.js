const validarCrearMetodoPago = (req, res, next) => {
  const { nombre, descripcion } = req.body;
  const errores = [];

  if (!nombre || typeof nombre !== 'string' || !nombre.trim()) {
    errores.push('El nombre es obligatorio');
  } else if (nombre.trim().length > 50) {
    errores.push('El nombre no debe superar 50 caracteres');
  }

  if (descripcion !== undefined && descripcion !== null && descripcion !== '') {
    if (typeof descripcion !== 'string') {
      errores.push('La descripción debe ser texto');
    } else if (descripcion.trim().length > 200) {
      errores.push('La descripción no debe superar 200 caracteres');
    }
  }

  if (errores.length > 0) {
    return res.status(400).json({ success: false, error: errores.join('. ') });
  }

  next();
};

const validarActualizarMetodoPago = (req, res, next) => {
  const { nombre, descripcion, estado } = req.body;
  const errores = [];

  if (nombre !== undefined) {
    if (typeof nombre !== 'string' || !nombre.trim()) {
      errores.push('El nombre no puede estar vacío');
    } else if (nombre.trim().length > 50) {
      errores.push('El nombre no debe superar 50 caracteres');
    }
  }

  if (descripcion !== undefined && descripcion !== null && descripcion !== '') {
    if (typeof descripcion !== 'string') {
      errores.push('La descripción debe ser texto');
    } else if (descripcion.trim().length > 200) {
      errores.push('La descripción no debe superar 200 caracteres');
    }
  }

  if (estado !== undefined && typeof estado !== 'boolean') {
    errores.push('El estado debe ser true o false');
  }

  if (errores.length > 0) {
    return res.status(400).json({ success: false, error: errores.join('. ') });
  }

  next();
};

const validarId = (req, res, next) => {
  const id = parseInt(req.params.id);
  if (isNaN(id) || id <= 0) {
    return res.status(400).json({ success: false, error: 'El ID debe ser un número entero positivo' });
  }
  req.params.id = id;
  next();
};

module.exports = { validarCrearMetodoPago, validarActualizarMetodoPago, validarId };
