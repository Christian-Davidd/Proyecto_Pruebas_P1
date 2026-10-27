const { pool } = require('../config/database');

// Obtener métodos de pago
const obtenerMetodosPago = async (req, res) => {
  try {
    const resultado = await pool.query(
      'SELECT * FROM metodo_pago WHERE estado = true'
    );
    return res.status(200).json({ success: true, data: resultado.rows });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
};

// Obtener método por ID
const obtenerMetodoPagoPorId = async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await pool.query(
      'SELECT * FROM metodo_pago WHERE id_metodo_pago = $1',
      [id]
    );
    if (resultado.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Método de pago no encontrado' });
    }
    return res.status(200).json({ success: true, data: resultado.rows[0] });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
};

// Crear método de pago
const crearMetodoPago = async (req, res) => {
  try {
    const { nombre, descripcion } = req.body;

    const duplicado = await pool.query(
      'SELECT id_metodo_pago FROM metodo_pago WHERE nombre = $1',
      [nombre]
    );
    if (duplicado.rows.length > 0) {
      return res.status(409).json({ success: false, error: 'El nombre del método de pago ya existe' });
    }

    const resultado = await pool.query(
      'INSERT INTO metodo_pago (nombre, descripcion) VALUES ($1, $2) RETURNING *',
      [nombre, descripcion]
    );
    return res.status(201).json({ success: true, data: resultado.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ success: false, error: 'El nombre del método de pago ya existe' });
    }
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
};

// Actualizar método de pago
const actualizarMetodoPago = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, descripcion } = req.body;

    const existe = await pool.query(
      'SELECT id_metodo_pago FROM metodo_pago WHERE id_metodo_pago = $1',
      [id]
    );
    if (existe.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Método de pago no encontrado' });
    }

    if (nombre) {
      const duplicado = await pool.query(
        'SELECT id_metodo_pago FROM metodo_pago WHERE nombre = $1 AND id_metodo_pago != $2',
        [nombre, id]
      );
      if (duplicado.rows.length > 0) {
        return res.status(409).json({ success: false, error: 'El nombre del método de pago ya existe' });
      }
    }

    const resultado = await pool.query(
      'UPDATE metodo_pago SET nombre = COALESCE($1, nombre), descripcion = COALESCE($2, descripcion) WHERE id_metodo_pago = $3 RETURNING *',
      [nombre, descripcion, id]
    );
    return res.status(200).json({ success: true, data: resultado.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ success: false, error: 'El nombre del método de pago ya existe' });
    }
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
};

// Eliminar método (soft delete)
const eliminarMetodoPago = async (req, res) => {
  try {
    const { id } = req.params;

    const existe = await pool.query(
      'SELECT id_metodo_pago FROM metodo_pago WHERE id_metodo_pago = $1',
      [id]
    );
    if (existe.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Método de pago no encontrado' });
    }

    await pool.query(
      'UPDATE metodo_pago SET estado = false WHERE id_metodo_pago = $1',
      [id]
    );
    return res.status(200).json({ success: true, data: { mensaje: 'Método de pago eliminado correctamente' } });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
};

module.exports = {
  obtenerMetodosPago,
  obtenerMetodoPagoPorId,
  crearMetodoPago,
  actualizarMetodoPago,
  eliminarMetodoPago
};
