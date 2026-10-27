const validarCrearPlato = (req, res, next) => {
  const { nombre, descripcion, precio, categoria } = req.body;
  const errores = [];

  if (!nombre || typeof nombre !== 'string' || !nombre.trim()) {
    errores.push('El nombre es obligatorio');
  } else if (nombre.trim().length > 100) {
    errores.push('El nombre no debe superar 100 caracteres');
  }

  if (descripcion !== undefined && descripcion !== null && descripcion !== '') {
    if (typeof descripcion !== 'string') {
      errores.push('La descripción debe ser texto');
    }
  }

  if (precio === undefined || precio === null) {
    errores.push('El precio es obligatorio');
  } else {
    const precioNum = Number(precio);
    if (isNaN(precioNum) || precioNum <= 0) {
      errores.push('El precio debe ser un número mayor que cero');
    }
  }

  if (!categoria || typeof categoria !== 'string' || !categoria.trim()) {
    errores.push('La categoría es obligatoria');
  } else if (categoria.trim().length > 50) {
    errores.push('La categoría no debe superar 50 caracteres');
  }

  if (errores.length > 0) {
    return res.status(400).json({ success: false, error: errores.join('. ') });
  }

  next();
};

const validarActualizarPlato = (req, res, next) => {
  const { nombre, descripcion, precio, categoria, disponibilidad } = req.body;
  const errores = [];

  if (nombre !== undefined) {
    if (typeof nombre !== 'string' || !nombre.trim()) {
      errores.push('El nombre no puede estar vacío');
    } else if (nombre.trim().length > 100) {
      errores.push('El nombre no debe superar 100 caracteres');
    }
  }

  if (descripcion !== undefined && descripcion !== null && descripcion !== '') {
    if (typeof descripcion !== 'string') {
      errores.push('La descripción debe ser texto');
    }
  }

  if (precio !== undefined) {
    const precioNum = Number(precio);
    if (isNaN(precioNum) || precioNum <= 0) {
      errores.push('El precio debe ser un número mayor que cero');
    }
  }

  if (categoria !== undefined) {
    if (typeof categoria !== 'string' || !categoria.trim()) {
      errores.push('La categoría no puede estar vacía');
    } else if (categoria.trim().length > 50) {
      errores.push('La categoría no debe superar 50 caracteres');
    }
  }

  if (disponibilidad !== undefined && typeof disponibilidad !== 'boolean') {
    errores.push('La disponibilidad debe ser true o false');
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

module.exports = { validarCrearPlato, validarActualizarPlato, validarId };
