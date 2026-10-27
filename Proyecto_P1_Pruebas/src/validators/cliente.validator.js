const validarCrearCliente = (req, res, next) => {
  const { nombre, apellido, cedula, telefono, correo, direccion } = req.body;
  const errores = [];

  if (!nombre || typeof nombre !== 'string' || !nombre.trim()) {
    errores.push('El nombre es obligatorio');
  } else if (nombre.trim().length > 100) {
    errores.push('El nombre no debe superar 100 caracteres');
  }

  if (!apellido || typeof apellido !== 'string' || !apellido.trim()) {
    errores.push('El apellido es obligatorio');
  } else if (apellido.trim().length > 100) {
    errores.push('El apellido no debe superar 100 caracteres');
  }

  if (!cedula || typeof cedula !== 'string' || !cedula.trim()) {
    errores.push('La cédula es obligatoria');
  } else if (!/^\d{10}$/.test(cedula.trim())) {
    errores.push('La cédula debe tener exactamente 10 dígitos numéricos');
  }

  if (telefono !== undefined && telefono !== null && telefono !== '') {
    if (typeof telefono !== 'string' || telefono.trim().length > 15) {
      errores.push('El teléfono no debe superar 15 caracteres');
    }
  }

  if (correo !== undefined && correo !== null && correo !== '') {
    if (typeof correo !== 'string') {
      errores.push('El correo debe ser texto');
    } else if (correo.trim().length > 120) {
      errores.push('El correo no debe superar 120 caracteres');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
      errores.push('El formato del correo no es válido');
    }
  }

  if (direccion !== undefined && direccion !== null && direccion !== '') {
    if (typeof direccion !== 'string' || direccion.trim().length > 200) {
      errores.push('La dirección no debe superar 200 caracteres');
    }
  }

  if (errores.length > 0) {
    return res.status(400).json({ success: false, error: errores.join('. ') });
  }

  next();
};

const validarActualizarCliente = (req, res, next) => {
  const { nombre, apellido, cedula, telefono, correo, direccion } = req.body;
  const errores = [];

  if (nombre !== undefined) {
    if (typeof nombre !== 'string' || !nombre.trim()) {
      errores.push('El nombre no puede estar vacío');
    } else if (nombre.trim().length > 100) {
      errores.push('El nombre no debe superar 100 caracteres');
    }
  }

  if (apellido !== undefined) {
    if (typeof apellido !== 'string' || !apellido.trim()) {
      errores.push('El apellido no puede estar vacío');
    } else if (apellido.trim().length > 100) {
      errores.push('El apellido no debe superar 100 caracteres');
    }
  }

  if (cedula !== undefined) {
    if (typeof cedula !== 'string' || !/^\d{10}$/.test(cedula.trim())) {
      errores.push('La cédula debe tener exactamente 10 dígitos numéricos');
    }
  }

  if (telefono !== undefined && telefono !== null && telefono !== '') {
    if (typeof telefono !== 'string' || telefono.trim().length > 15) {
      errores.push('El teléfono no debe superar 15 caracteres');
    }
  }

  if (correo !== undefined && correo !== null && correo !== '') {
    if (typeof correo !== 'string') {
      errores.push('El correo debe ser texto');
    } else if (correo.trim().length > 120) {
      errores.push('El correo no debe superar 120 caracteres');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
      errores.push('El formato del correo no es válido');
    }
  }

  if (direccion !== undefined && direccion !== null && direccion !== '') {
    if (typeof direccion !== 'string' || direccion.trim().length > 200) {
      errores.push('La dirección no debe superar 200 caracteres');
    }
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

module.exports = { validarCrearCliente, validarActualizarCliente, validarId };
