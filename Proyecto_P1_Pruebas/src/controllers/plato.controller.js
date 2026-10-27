const { pool } = require('../config/database');

// Obtener platos con filtros
const obtenerPlatos = async (req, res) => {
  try {
    const { categoria, disponibilidad, precio_min, precio_max } = req.query;
    let consulta = 'SELECT * FROM plato WHERE 1=1';
    const parametros = [];
    let indice = 1;

    if (categoria) {
      consulta += ` AND categoria = $${indice}`;
      parametros.push(categoria);
      indice++;
    }

    if (disponibilidad !== undefined) {
      consulta += ` AND disponibilidad = $${indice}`;
      parametros.push(disponibilidad);
      indice++;
    }

    if (precio_min) {
      consulta += ` AND precio >= $${indice}`;
      parametros.push(precio_min);
      indice++;
    }

    if (precio_max) {
      consulta += ` AND precio <= $${indice}`;
      parametros.push(precio_max);
      indice++;
    }

    const resultado = await pool.query(consulta, parametros);
    return res.status(200).json({ success: true, data: resultado.rows });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
};

// Obtener plato por ID
const obtenerPlatoPorId = async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await pool.query(
      'SELECT * FROM plato WHERE id_plato = $1',
      [id]
    );
    if (resultado.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Plato no encontrado' });
    }
    return res.status(200).json({ success: true, data: resultado.rows[0] });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
};

// Crear plato
const crearPlato = async (req, res) => {
  try {
    const { nombre, descripcion, precio, categoria } = req.body;
    const resultado = await pool.query(
      'INSERT INTO plato (nombre, descripcion, precio, categoria) VALUES ($1, $2, $3, $4) RETURNING *',
      [nombre, descripcion, precio, categoria]
    );
    return res.status(201).json({ success: true, data: resultado.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ success: false, error: 'Dato duplicado encontrado' });
    }
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
};

// Actualizar plato
const actualizarPlato = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, descripcion, precio, categoria, disponibilidad } = req.body;

    const existe = await pool.query(
      'SELECT id_plato FROM plato WHERE id_plato = $1',
      [id]
    );
    if (existe.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Plato no encontrado' });
    }

    const resultado = await pool.query(
      'UPDATE plato SET nombre = COALESCE($1, nombre), descripcion = COALESCE($2, descripcion), precio = COALESCE($3, precio), categoria = COALESCE($4, categoria), disponibilidad = COALESCE($5, disponibilidad) WHERE id_plato = $6 RETURNING *',
      [nombre, descripcion, precio, categoria, disponibilidad, id]
    );
    return res.status(200).json({ success: true, data: resultado.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ success: false, error: 'Dato duplicado encontrado' });
    }
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
};

// Eliminar plato (soft delete)
const eliminarPlato = async (req, res) => {
  try {
    const { id } = req.params;

    const existe = await pool.query(
      'SELECT id_plato FROM plato WHERE id_plato = $1',
      [id]
    );
    if (existe.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Plato no encontrado' });
    }

    await pool.query(
      'UPDATE plato SET disponibilidad = false WHERE id_plato = $1',
      [id]
    );
    return res.status(200).json({ success: true, data: { mensaje: 'Plato eliminado correctamente' } });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
};

module.exports = {
  obtenerPlatos,
  obtenerPlatoPorId,
  crearPlato,
  actualizarPlato,
  eliminarPlato
};
