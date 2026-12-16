const { randomInt } = require('node:crypto');
const { pool } = require('../config/database');

const tasaIva = Number.parseFloat(process.env.IVA_RATE) || 0.15;

// Generar número de factura
const generarNumeroFactura = () => {
  const marca = Date.now().toString();
  const aleatorio = randomInt(0, 36 ** 6).toString(36).padStart(6, '0').toUpperCase();
  return `FAC-${marca}-${aleatorio}`;
};

// Obtener facturas con filtros
const obtenerFacturas = async (req, res) => {
  try {
    const { id_cliente, id_metodo_pago, estado, fecha_inicio, fecha_fin } = req.query;
    let consulta = `
      SELECT f.*, 
        c.nombre AS cliente_nombre, c.apellido AS cliente_apellido, c.cedula AS cliente_cedula,
        mp.nombre AS metodo_pago_nombre
      FROM factura f
      JOIN cliente c ON f.id_cliente = c.id_cliente
      JOIN metodo_pago mp ON f.id_metodo_pago = mp.id_metodo_pago
      WHERE 1=1
    `;
    const parametros = [];
    let indice = 1;

    if (id_cliente) {
      consulta += ` AND f.id_cliente = $${indice}`;
      parametros.push(id_cliente);
      indice++;
    }

    if (id_metodo_pago) {
      consulta += ` AND f.id_metodo_pago = $${indice}`;
      parametros.push(id_metodo_pago);
      indice++;
    }

    if (estado) {
      consulta += ` AND f.estado = $${indice}`;
      parametros.push(estado);
      indice++;
    }

    if (fecha_inicio) {
      consulta += ` AND f.fecha_emision >= $${indice}`;
      parametros.push(fecha_inicio);
      indice++;
    }

    if (fecha_fin) {
      consulta += ` AND f.fecha_emision <= $${indice}`;
      parametros.push(fecha_fin);
      indice++;
    }

    consulta += ' ORDER BY f.fecha_emision DESC';

    const resultado = await pool.query(consulta, parametros);
    return res.status(200).json({ success: true, data: resultado.rows });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
};

// Obtener factura por ID
const obtenerFacturaPorId = async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await pool.query(
      `SELECT f.*, 
        c.nombre AS cliente_nombre, c.apellido AS cliente_apellido, c.cedula AS cliente_cedula, c.correo AS cliente_correo, c.telefono AS cliente_telefono,
        mp.nombre AS metodo_pago_nombre
      FROM factura f
      JOIN cliente c ON f.id_cliente = c.id_cliente
      JOIN metodo_pago mp ON f.id_metodo_pago = mp.id_metodo_pago
      WHERE f.id_factura = $1`,
      [id]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Factura no encontrada' });
    }

    return res.status(200).json({ success: true, data: resultado.rows[0] });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
};

// Crear factura con transacción
const crearFactura = async (req, res) => {
  const cliente = await pool.connect();
  try {
    const { id_cliente, id_metodo_pago, detalles } = req.body;

    await cliente.query('BEGIN');

    // Verificar cliente activo
    const clienteExiste = await cliente.query(
      'SELECT id_cliente FROM cliente WHERE id_cliente = $1 AND estado = true',
      [id_cliente]
    );
    if (clienteExiste.rows.length === 0) {
      await cliente.query('ROLLBACK');
      return res.status(400).json({ success: false, error: 'Cliente no encontrado o inactivo' });
    }

    // Verificar método de pago
    const metodoExiste = await cliente.query(
      'SELECT id_metodo_pago FROM metodo_pago WHERE id_metodo_pago = $1 AND estado = true',
      [id_metodo_pago]
    );
    if (metodoExiste.rows.length === 0) {
      await cliente.query('ROLLBACK');
      return res.status(400).json({ success: false, error: 'Método de pago no encontrado o inactivo' });
    }

    // Verificar platos y construir detalles
    const detallesFactura = [];
    let subtotal = 0;

    for (const item of detalles) {
      const platoResultado = await cliente.query(
        'SELECT id_plato, nombre, precio FROM plato WHERE id_plato = $1 AND disponibilidad = true',
        [item.id_plato]
      );
      if (platoResultado.rows.length === 0) {
        await cliente.query('ROLLBACK');
        return res.status(400).json({ success: false, error: `Plato ${item.id_plato} no encontrado o no disponible` });
      }

      const plato = platoResultado.rows[0];
      const precioUnitario = Number.parseFloat(plato.precio);
      const cantidad = Number.parseInt(item.cantidad);

      detallesFactura.push({
        id_plato: plato.id_plato,
        nombre: plato.nombre,
        cantidad: cantidad,
        precio_unitario: precioUnitario
      });

      subtotal += cantidad * precioUnitario;
    }

    subtotal = Math.round(subtotal * 100) / 100;
    const iva = Math.round(subtotal * tasaIva * 100) / 100;
    const total = Math.round((subtotal + iva) * 100) / 100;
    const numeroFactura = generarNumeroFactura();

    const resultado = await cliente.query(
      `INSERT INTO factura (numero_factura, id_cliente, id_metodo_pago, detalles, subtotal, iva, total)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [numeroFactura, id_cliente, id_metodo_pago, JSON.stringify(detallesFactura), subtotal, iva, total]
    );

    await cliente.query('COMMIT');
    return res.status(201).json({ success: true, data: resultado.rows[0] });
  } catch (error) {
    await cliente.query('ROLLBACK');
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  } finally {
    cliente.release();
  }
};

// Actualizar factura con transacción
const actualizarFactura = async (req, res) => {
  const conexion = await pool.connect();
  try {
    const { id } = req.params;
    const { id_cliente, id_metodo_pago, detalles } = req.body;

    await conexion.query('BEGIN');

    // Verificar factura existe
    const facturaExiste = await conexion.query(
      'SELECT * FROM factura WHERE id_factura = $1',
      [id]
    );
    if (facturaExiste.rows.length === 0) {
      await conexion.query('ROLLBACK');
      return res.status(404).json({ success: false, error: 'Factura no encontrada' });
    }

    const facturaActual = facturaExiste.rows[0];

    // Verificar si está anulada
    if (facturaActual.estado === 'ANULADA') {
      await conexion.query('ROLLBACK');
      return res.status(400).json({ success: false, error: 'No se puede modificar una factura anulada' });
    }

    let nuevoIdCliente = facturaActual.id_cliente;
    let nuevoIdMetodoPago = facturaActual.id_metodo_pago;
    let nuevosDetalles = JSON.stringify(facturaActual.detalles);
    let nuevoSubtotal = Number.parseFloat(facturaActual.subtotal);
    let nuevoIva = Number.parseFloat(facturaActual.iva);
    let nuevoTotal = Number.parseFloat(facturaActual.total);

    // Verificar nuevo cliente
    if (id_cliente) {
      const clienteExiste = await conexion.query(
        'SELECT id_cliente FROM cliente WHERE id_cliente = $1 AND estado = true',
        [id_cliente]
      );
      if (clienteExiste.rows.length === 0) {
        await conexion.query('ROLLBACK');
        return res.status(400).json({ success: false, error: 'Cliente no encontrado o inactivo' });
      }
      nuevoIdCliente = id_cliente;
    }

    // Verificar nuevo método de pago
    if (id_metodo_pago) {
      const metodoExiste = await conexion.query(
        'SELECT id_metodo_pago FROM metodo_pago WHERE id_metodo_pago = $1 AND estado = true',
        [id_metodo_pago]
      );
      if (metodoExiste.rows.length === 0) {
        await conexion.query('ROLLBACK');
        return res.status(400).json({ success: false, error: 'Método de pago no encontrado o inactivo' });
      }
      nuevoIdMetodoPago = id_metodo_pago;
    }

    // Recalcular si hay nuevos detalles
    if (detalles) {
      const detallesFactura = [];
      let subtotal = 0;

      for (const item of detalles) {
        const platoResultado = await conexion.query(
          'SELECT id_plato, nombre, precio FROM plato WHERE id_plato = $1 AND disponibilidad = true',
          [item.id_plato]
        );
        if (platoResultado.rows.length === 0) {
          await conexion.query('ROLLBACK');
          return res.status(400).json({ success: false, error: `Plato ${item.id_plato} no encontrado o no disponible` });
        }

        const plato = platoResultado.rows[0];
        const precioUnitario = Number.parseFloat(plato.precio);
        const cantidad = Number.parseInt(item.cantidad);

        detallesFactura.push({
          id_plato: plato.id_plato,
          nombre: plato.nombre,
          cantidad: cantidad,
          precio_unitario: precioUnitario
        });

        subtotal += cantidad * precioUnitario;
      }

      nuevoSubtotal = Math.round(subtotal * 100) / 100;
      nuevoIva = Math.round(nuevoSubtotal * tasaIva * 100) / 100;
      nuevoTotal = Math.round((nuevoSubtotal + nuevoIva) * 100) / 100;
      nuevosDetalles = JSON.stringify(detallesFactura);
    }

    const resultado = await conexion.query(
      `UPDATE factura SET id_cliente = $1, id_metodo_pago = $2, detalles = $3, subtotal = $4, iva = $5, total = $6
       WHERE id_factura = $7 RETURNING *`,
      [nuevoIdCliente, nuevoIdMetodoPago, nuevosDetalles, nuevoSubtotal, nuevoIva, nuevoTotal, id]
    );

    await conexion.query('COMMIT');
    return res.status(200).json({ success: true, data: resultado.rows[0] });
  } catch (error) {
    await conexion.query('ROLLBACK');
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  } finally {
    conexion.release();
  }
};

// Anular factura
const eliminarFactura = async (req, res) => {
  try {
    const { id } = req.params;

    const existe = await pool.query(
      'SELECT id_factura, estado FROM factura WHERE id_factura = $1',
      [id]
    );
    if (existe.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Factura no encontrada' });
    }

    if (existe.rows[0].estado === 'ANULADA') {
      return res.status(400).json({ success: false, error: 'La factura ya está anulada' });
    }

    const resultado = await pool.query(
      "UPDATE factura SET estado = 'ANULADA' WHERE id_factura = $1 RETURNING *",
      [id]
    );
    return res.status(200).json({ success: true, data: resultado.rows[0] });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
};

module.exports = {
  obtenerFacturas,
  obtenerFacturaPorId,
  crearFactura,
  actualizarFactura,
  eliminarFactura
};
