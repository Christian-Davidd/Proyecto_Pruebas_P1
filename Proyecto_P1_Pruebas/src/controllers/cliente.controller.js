const { pool } = require('../config/database');

// Obtener todos los clientes
const obtenerClientes = async (req, res) => {
  try {
    const resultado = await pool.query(
      'SELECT * FROM cliente WHERE estado = true'
    );
    return res.status(200).json({ success: true, data: resultado.rows });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
};

// Obtener cliente por ID
const obtenerClientePorId = async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await pool.query(
      'SELECT * FROM cliente WHERE id_cliente = $1',
      [id]
    );
    if (resultado.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Cliente no encontrado' });
    }
    return res.status(200).json({ success: true, data: resultado.rows[0] });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
};

// Crear cliente
const crearCliente = async (req, res) => {
  try {
    const { cedula, nombre, apellido, telefono, correo, direccion } = req.body;

    const duplicadoCedula = await pool.query(
      'SELECT id_cliente FROM cliente WHERE cedula = $1',
      [cedula]
    );
    if (duplicadoCedula.rows.length > 0) {
      return res.status(409).json({ success: false, error: 'La cédula ya está registrada' });
    }

    const duplicadoCorreo = await pool.query(
      'SELECT id_cliente FROM cliente WHERE correo = $1',
      [correo]
    );
    if (duplicadoCorreo.rows.length > 0) {
      return res.status(409).json({ success: false, error: 'El correo ya está registrado' });
    }

    const resultado = await pool.query(
      'INSERT INTO cliente (cedula, nombre, apellido, telefono, correo, direccion) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [cedula, nombre, apellido, telefono, correo || null, direccion]
    );
    return res.status(201).json({ success: true, data: resultado.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ success: false, error: 'Dato duplicado encontrado' });
    }
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
};

// Actualizar cliente
const actualizarCliente = async (req, res) => {
  try {
    const { id } = req.params;
    const { cedula, nombre, apellido, telefono, correo, direccion } = req.body;

    const existe = await pool.query(
      'SELECT id_cliente FROM cliente WHERE id_cliente = $1',
      [id]
    );
    if (existe.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Cliente no encontrado' });
    }

    if (cedula) {
      const duplicadoCedula = await pool.query(
        'SELECT id_cliente FROM cliente WHERE cedula = $1 AND id_cliente != $2',
        [cedula, id]
      );
      if (duplicadoCedula.rows.length > 0) {
        return res.status(409).json({ success: false, error: 'La cédula ya está registrada' });
      }
    }

    if (correo) {
      const duplicadoCorreo = await pool.query(
        'SELECT id_cliente FROM cliente WHERE correo = $1 AND id_cliente != $2',
        [correo, id]
      );
      if (duplicadoCorreo.rows.length > 0) {
        return res.status(409).json({ success: false, error: 'El correo ya está registrado' });
      }
    }

    const resultado = await pool.query(
      "UPDATE cliente SET cedula = COALESCE($1, cedula), nombre = COALESCE($2, nombre), apellido = COALESCE($3, apellido), telefono = COALESCE($4, telefono), correo = NULLIF(COALESCE($5, correo), ''), direccion = COALESCE($6, direccion) WHERE id_cliente = $7 RETURNING *",
      [cedula, nombre, apellido, telefono, correo, direccion, id]
    );
    return res.status(200).json({ success: true, data: resultado.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ success: false, error: 'Dato duplicado encontrado' });
    }
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
};

// Eliminar cliente (soft delete)
const eliminarCliente = async (req, res) => {
  try {
    const { id } = req.params;

    const existe = await pool.query(
      'SELECT id_cliente FROM cliente WHERE id_cliente = $1',
      [id]
    );
    if (existe.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Cliente no encontrado' });
    }

    await pool.query(
      'UPDATE cliente SET estado = false WHERE id_cliente = $1',
      [id]
    );
    return res.status(200).json({ success: true, data: { mensaje: 'Cliente eliminado correctamente' } });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
};

module.exports = {
  obtenerClientes,
  obtenerClientePorId,
  crearCliente,
  actualizarCliente,
  eliminarCliente
};
