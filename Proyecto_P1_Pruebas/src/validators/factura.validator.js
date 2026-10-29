const validarId = require('./id.validator');

const esEnteroPositivo = (valor) => {
  const numero = Number.parseInt(valor);
  return !Number.isNaN(numero) && numero > 0;
};

const validarDetalles = (detalles, errores) => {
  if (!Array.isArray(detalles) || detalles.length === 0) {
    errores.push('Los detalles deben ser un arreglo con al menos un plato');
    return;
  }
  detalles.forEach((item, index) => {
    if (!esEnteroPositivo(item.id_plato)) {
      errores.push(`Detalle ${index + 1}: id_plato inválido`);
    }
    if (!esEnteroPositivo(item.cantidad)) {
      errores.push(`Detalle ${index + 1}: la cantidad debe ser mayor que cero`);
    }
  });
};

const validarFactura = (req, res, next, esActualizacion) => {
  const { id_cliente, id_metodo_pago, detalles } = req.body;
  const errores = [];

  if ((!esActualizacion || id_cliente !== undefined) && !esEnteroPositivo(id_cliente)) {
    errores.push('El id_cliente debe ser un número entero positivo');
  }
  if ((!esActualizacion || id_metodo_pago !== undefined) && !esEnteroPositivo(id_metodo_pago)) {
    errores.push('El id_metodo_pago debe ser un número entero positivo');
  }
  if (!esActualizacion || detalles !== undefined) {
    validarDetalles(detalles, errores);
  }
  if (errores.length > 0) {
    return res.status(400).json({ success: false, error: errores.join('. ') });
  }
  next();
};

const validarCrearFactura = (req, res, next) => validarFactura(req, res, next, false);
const validarActualizarFactura = (req, res, next) => validarFactura(req, res, next, true);

module.exports = { validarCrearFactura, validarActualizarFactura, validarId };
