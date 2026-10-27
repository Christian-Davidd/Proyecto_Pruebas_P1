const validarCrearFactura = (req, res, next) => {
  const { id_cliente, id_metodo_pago, detalles } = req.body;
  const errores = [];

  if (!id_cliente || isNaN(parseInt(id_cliente)) || parseInt(id_cliente) <= 0) {
    errores.push('El id_cliente debe ser un número entero positivo');
  }

  if (!id_metodo_pago || isNaN(parseInt(id_metodo_pago)) || parseInt(id_metodo_pago) <= 0) {
    errores.push('El id_metodo_pago debe ser un número entero positivo');
  }

  if (!detalles || !Array.isArray(detalles) || detalles.length === 0) {
    errores.push('Los detalles deben ser un arreglo con al menos un plato');
  } else {
    detalles.forEach((item, index) => {
      if (!item.id_plato || isNaN(parseInt(item.id_plato)) || parseInt(item.id_plato) <= 0) {
        errores.push(`Detalle ${index + 1}: id_plato inválido`);
      }
      if (!item.cantidad || isNaN(parseInt(item.cantidad)) || parseInt(item.cantidad) <= 0) {
        errores.push(`Detalle ${index + 1}: la cantidad debe ser mayor que cero`);
      }
    });
  }

  if (errores.length > 0) {
    return res.status(400).json({ success: false, error: errores.join('. ') });
  }

  next();
};

const validarActualizarFactura = (req, res, next) => {
  const { id_cliente, id_metodo_pago, detalles } = req.body;
  const errores = [];

  if (id_cliente !== undefined) {
    if (isNaN(parseInt(id_cliente)) || parseInt(id_cliente) <= 0) {
      errores.push('El id_cliente debe ser un número entero positivo');
    }
  }

  if (id_metodo_pago !== undefined) {
    if (isNaN(parseInt(id_metodo_pago)) || parseInt(id_metodo_pago) <= 0) {
      errores.push('El id_metodo_pago debe ser un número entero positivo');
    }
  }

  if (detalles !== undefined) {
    if (!Array.isArray(detalles) || detalles.length === 0) {
      errores.push('Los detalles deben ser un arreglo con al menos un plato');
    } else {
      detalles.forEach((item, index) => {
        if (!item.id_plato || isNaN(parseInt(item.id_plato)) || parseInt(item.id_plato) <= 0) {
          errores.push(`Detalle ${index + 1}: id_plato inválido`);
        }
        if (!item.cantidad || isNaN(parseInt(item.cantidad)) || parseInt(item.cantidad) <= 0) {
          errores.push(`Detalle ${index + 1}: la cantidad debe ser mayor que cero`);
        }
      });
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

module.exports = { validarCrearFactura, validarActualizarFactura, validarId };
