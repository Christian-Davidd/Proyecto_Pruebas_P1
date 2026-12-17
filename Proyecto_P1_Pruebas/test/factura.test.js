const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/config/database');

describe('API de Facturas', () => {
  let clienteId;
  let clienteInactivoId;
  let metodoId;
  let metodoInactivoId;
  let platoId1;
  let platoId2;
  let platoNoDisponibleId;
  let facturaId;
  let numeroFactura;

  const IVA_RATE = 0.15;

  beforeAll(async () => {
    // Set IVA_RATE in environment
    process.env.IVA_RATE = '0.15';

    // Clean all tables (respect FK order)
    await pool.query('DELETE FROM factura');
    await pool.query('DELETE FROM cliente');
    await pool.query('DELETE FROM metodo_pago');
    await pool.query('DELETE FROM plato');

    // Create test cliente (active)
    const clienteRes = await pool.query(
      `INSERT INTO cliente (nombre, apellido, cedula, telefono, correo, direccion, estado)
       VALUES ('Carlos', 'Gómez', '1111111111', '0991111111', 'carlos@test.com', 'Quito', true)
       RETURNING id_cliente`
    );
    clienteId = clienteRes.rows[0].id_cliente;

    // Create inactive cliente
    const clienteInactivoRes = await pool.query(
      `INSERT INTO cliente (nombre, apellido, cedula, telefono, correo, direccion, estado)
       VALUES ('Inactivo', 'User', '2222222222', '0992222222', 'inactivo@test.com', 'Quito', false)
       RETURNING id_cliente`
    );
    clienteInactivoId = clienteInactivoRes.rows[0].id_cliente;


    // Create test metodo_pago (active)
    const metodoRes = await pool.query(
      `INSERT INTO metodo_pago (nombre, descripcion, estado)
       VALUES ('Efectivo', 'Pago en efectivo', true)
       RETURNING id_metodo_pago`
    );
    metodoId = metodoRes.rows[0].id_metodo_pago;


    // Create inactive metodo_pago
    const metodoInactivoRes = await pool.query(
      `INSERT INTO metodo_pago (nombre, descripcion, estado)
       VALUES ('Bitcoin', 'Pago crypto', false)
       RETURNING id_metodo_pago`
    );
    metodoInactivoId = metodoInactivoRes.rows[0].id_metodo_pago;

    // Create test platos (available)
    const plato1Res = await pool.query(
      `INSERT INTO plato (nombre, descripcion, precio, categoria, disponibilidad)
       VALUES ('Ceviche', 'Ceviche de camarón', 12.50, 'Mariscos', true)
       RETURNING id_plato`
    );
    platoId1 = plato1Res.rows[0].id_plato;

    const plato2Res = await pool.query(
      `INSERT INTO plato (nombre, descripcion, precio, categoria, disponibilidad)
       VALUES ('Encebollado', 'Sopa de pescado', 5.00, 'Sopas', true)
       RETURNING id_plato`
    );
    platoId2 = plato2Res.rows[0].id_plato;

    // Create unavailable plato
    const platoNoDispRes = await pool.query(
      `INSERT INTO plato (nombre, descripcion, precio, categoria, disponibilidad)
       VALUES ('Plato Agotado', 'No disponible', 8.00, 'Otros', false)
       RETURNING id_plato`
    );
    platoNoDisponibleId = platoNoDispRes.rows[0].id_plato;
  });

  afterAll(async () => {
    await pool.query('DELETE FROM factura');
    await pool.query('DELETE FROM cliente');
    await pool.query('DELETE FROM metodo_pago');
    await pool.query('DELETE FROM plato');
  });

  // ───────────────────────── POST ─────────────────────────
  describe('POST /api/facturas', () => {
    it('debe crear una factura correctamente', async () => {
      const res = await request(app)
        .post('/api/facturas')
        .send({
          id_cliente: clienteId,
          id_metodo_pago: metodoId,
          detalles: [
            { id_plato: platoId1, cantidad: 2 },
            { id_plato: platoId2, cantidad: 1 }
          ]
        });
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id_factura');
      expect(res.body.data).toHaveProperty('numero_factura');
      expect(res.body.data.id_cliente).toBe(clienteId);
      expect(res.body.data.id_metodo_pago).toBe(metodoId);
      expect(res.body.data.estado).toBe('EMITIDA');

      facturaId = res.body.data.id_factura;
      numeroFactura = res.body.data.numero_factura;

      // Verify calculations: 2*12.50 + 1*5.00 = 30.00
      const expectedSubtotal = 30.00;
      const expectedIva = parseFloat((expectedSubtotal * IVA_RATE).toFixed(2));
      const expectedTotal = parseFloat((expectedSubtotal + expectedIva).toFixed(2));

      expect(parseFloat(res.body.data.subtotal)).toBeCloseTo(expectedSubtotal, 2);
      expect(parseFloat(res.body.data.iva)).toBeCloseTo(expectedIva, 2);
      expect(parseFloat(res.body.data.total)).toBeCloseTo(expectedTotal, 2);
    });

    it('debe verificar que los precios vienen de la base de datos, no del request', async () => {
      const res = await request(app)
        .post('/api/facturas')
        .send({
          id_cliente: clienteId,
          id_metodo_pago: metodoId,
          detalles: [
            { id_plato: platoId1, cantidad: 1, precio: 999.99 }
          ]
        });
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);

      // Should use DB price (12.50), not the request price (999.99)
      const expectedSubtotal = 12.50;
      expect(parseFloat(res.body.data.subtotal)).toBeCloseTo(expectedSubtotal, 2);
    });

    it('debe verificar que numero_factura es único y auto-generado', async () => {
      expect(numeroFactura).toBeDefined();
      expect(typeof numeroFactura).toBe('string');
      expect(numeroFactura.length).toBeGreaterThan(0);

      // Create another factura and verify different numero_factura
      const res = await request(app)
        .post('/api/facturas')
        .send({
          id_cliente: clienteId,
          id_metodo_pago: metodoId,
          detalles: [
            { id_plato: platoId2, cantidad: 3 }
          ]
        });
      expect(res.status).toBe(201);
      expect(res.body.data.numero_factura).not.toBe(numeroFactura);
    });

    it('debe rechazar factura para cliente inexistente', async () => {
      const res = await request(app)
        .post('/api/facturas')
        .send({
          id_cliente: 999999,
          id_metodo_pago: metodoId,
          detalles: [
            { id_plato: platoId1, cantidad: 1 }
          ]
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar factura para cliente inactivo', async () => {
      const res = await request(app)
        .post('/api/facturas')
        .send({
          id_cliente: clienteInactivoId,
          id_metodo_pago: metodoId,
          detalles: [
            { id_plato: platoId1, cantidad: 1 }
          ]
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar factura para método de pago inactivo', async () => {
      const res = await request(app)
        .post('/api/facturas')
        .send({
          id_cliente: clienteId,
          id_metodo_pago: metodoInactivoId,
          detalles: [
            { id_plato: platoId1, cantidad: 1 }
          ]
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar factura para plato no disponible', async () => {
      const res = await request(app)
        .post('/api/facturas')
        .send({
          id_cliente: clienteId,
          id_metodo_pago: metodoId,
          detalles: [
            { id_plato: platoNoDisponibleId, cantidad: 1 }
          ]
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar detalles vacíos', async () => {
      const res = await request(app)
        .post('/api/facturas')
        .send({
          id_cliente: clienteId,
          id_metodo_pago: metodoId,
          detalles: []
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar sin detalles', async () => {
      const res = await request(app)
        .post('/api/facturas')
        .send({
          id_cliente: clienteId,
          id_metodo_pago: metodoId
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar cantidad menor o igual a 0', async () => {
      const res = await request(app)
        .post('/api/facturas')
        .send({
          id_cliente: clienteId,
          id_metodo_pago: metodoId,
          detalles: [
            { id_plato: platoId1, cantidad: 0 }
          ]
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar cantidad negativa', async () => {
      const res = await request(app)
        .post('/api/facturas')
        .send({
          id_cliente: clienteId,
          id_metodo_pago: metodoId,
          detalles: [
            { id_plato: platoId1, cantidad: -2 }
          ]
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  // ───────────────────────── GET all + filters ─────────────────────────
  describe('GET /api/facturas', () => {
    it('debe listar facturas', async () => {
      const res = await request(app).get('/api/facturas');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });

    it('debe filtrar por id_cliente', async () => {
      const res = await request(app).get(`/api/facturas?id_cliente=${clienteId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      res.body.data.forEach(factura => {
        expect(factura.id_cliente).toBe(clienteId);
      });
    });

    it('debe filtrar por id_metodo_pago', async () => {
      const res = await request(app).get(`/api/facturas?id_metodo_pago=${metodoId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      res.body.data.forEach(factura => {
        expect(factura.id_metodo_pago).toBe(metodoId);
      });
    });

    it('debe filtrar por estado', async () => {
      const res = await request(app).get('/api/facturas?estado=EMITIDA');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      res.body.data.forEach(factura => {
        expect(factura.estado).toBe('EMITIDA');
      });
    });

    it('debe filtrar por rango de fechas', async () => {
      const hoy = new Date();
      const ayer = new Date(hoy);
      ayer.setDate(ayer.getDate() - 1);
      const manana = new Date(hoy);
      manana.setDate(manana.getDate() + 1);

      const fechaInicio = ayer.toISOString().split('T')[0];
      const fechaFin = manana.toISOString().split('T')[0];

      const res = await request(app)
        .get(`/api/facturas?fecha_inicio=${fechaInicio}&fecha_fin=${fechaFin}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });

    it('debe retornar vacío para rango de fechas sin resultados', async () => {
      const res = await request(app)
        .get('/api/facturas?fecha_inicio=2000-01-01&fecha_fin=2000-01-02');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(0);
    });
  });

  // ───────────────────────── GET by id ─────────────────────────
  describe('GET /api/facturas/:id', () => {
    it('debe obtener una factura por ID con información relacionada', async () => {
      const res = await request(app).get(`/api/facturas/${facturaId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id_factura).toBe(facturaId);
      expect(res.body.data.numero_factura).toBe(numeroFactura);
      expect(res.body.data).toHaveProperty('detalles');
    });

    it('debe retornar 404 para ID inexistente', async () => {
      const res = await request(app).get('/api/facturas/999999');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('debe retornar 400 para ID inválido', async () => {
      const res = await request(app).get('/api/facturas/abc');
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  // ───────────────────────── PUT ─────────────────────────
  describe('PUT /api/facturas/:id', () => {
    it('conserva precios y detalles cuando solo cambian el cliente y el método', async () => {
      const antes = await request(app).get(`/api/facturas/${facturaId}`).expect(200);
      const actualizada = await request(app).put(`/api/facturas/${facturaId}`)
        .send({ id_cliente: clienteId, id_metodo_pago: metodoId }).expect(200);
      expect(actualizada.body.data).toEqual(expect.objectContaining({
        id_cliente: clienteId,
        id_metodo_pago: metodoId,
        detalles: antes.body.data.detalles,
        subtotal: antes.body.data.subtotal,
        iva: antes.body.data.iva,
        total: antes.body.data.total
      }));
    });

    it('rechaza un nuevo cliente, método o plato inactivo sin cambiar la factura', async () => {
      const url = `/api/facturas/${facturaId}`;
      const original = await request(app).get(url).expect(200);
      await request(app).put(url).send({ id_cliente: clienteInactivoId }).expect(400, {
        success: false, error: 'Cliente no encontrado o inactivo'
      });
      await request(app).put(url).send({ id_metodo_pago: metodoInactivoId }).expect(400, {
        success: false, error: 'Método de pago no encontrado o inactivo'
      });
      await request(app).put(url).send({
        detalles: [{ id_plato: platoNoDisponibleId, cantidad: 1 }]
      }).expect(400, { success: false, error: `Plato ${platoNoDisponibleId} no encontrado o no disponible` });
      await request(app).get(url).expect(200, original.body);
    });

    it('debe actualizar una factura con nuevos detalles y recalcular', async () => {
      const res = await request(app)
        .put(`/api/facturas/${facturaId}`)
        .send({
          detalles: [
            { id_plato: platoId1, cantidad: 3 },
            { id_plato: platoId2, cantidad: 2 }
          ]
        });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify recalculation: 3*12.50 + 2*5.00 = 47.50
      const expectedSubtotal = 47.50;
      const expectedIva = parseFloat((expectedSubtotal * IVA_RATE).toFixed(2));
      const expectedTotal = parseFloat((expectedSubtotal + expectedIva).toFixed(2));

      expect(parseFloat(res.body.data.subtotal)).toBeCloseTo(expectedSubtotal, 2);
      expect(parseFloat(res.body.data.iva)).toBeCloseTo(expectedIva, 2);
      expect(parseFloat(res.body.data.total)).toBeCloseTo(expectedTotal, 2);
    });

    it('debe retornar 404 para ID inexistente', async () => {
      const res = await request(app)
        .put('/api/facturas/999999')
        .send({
          detalles: [
            { id_plato: platoId1, cantidad: 1 }
          ]
        });
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  // ───────────────────────── DELETE (anular) ─────────────────────────
  describe('DELETE /api/facturas/:id', () => {
    let facturaParaAnularId;

    beforeAll(async () => {
      // Create a factura specifically for anulación tests
      const res = await request(app)
        .post('/api/facturas')
        .send({
          id_cliente: clienteId,
          id_metodo_pago: metodoId,
          detalles: [
            { id_plato: platoId2, cantidad: 1 }
          ]
        });
      facturaParaAnularId = res.body.data.id_factura;
    });

    it('debe anular una factura (cambiar estado a ANULADA)', async () => {
      const res = await request(app).delete(`/api/facturas/${facturaParaAnularId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify the factura is now ANULADA
      const check = await request(app).get(`/api/facturas/${facturaParaAnularId}`);
      expect(check.body.data.estado).toBe('ANULADA');
    });

    it('debe rechazar doble anulación', async () => {
      const res = await request(app).delete(`/api/facturas/${facturaParaAnularId}`);
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar modificación de factura anulada', async () => {
      const res = await request(app)
        .put(`/api/facturas/${facturaParaAnularId}`)
        .send({
          detalles: [
            { id_plato: platoId1, cantidad: 1 }
          ]
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('debe retornar 404 para ID inexistente', async () => {
      const res = await request(app).delete('/api/facturas/999999');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });
});
