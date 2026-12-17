const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/config/database');

describe('API de Métodos de Pago', () => {
  let metodoId;

  beforeAll(async () => {
    // Clean test data (respect FK order)
    await pool.query('DELETE FROM factura');
    await pool.query('DELETE FROM metodo_pago');
  });

  afterAll(async () => {
    await pool.query('DELETE FROM factura');
    await pool.query('DELETE FROM metodo_pago');
  });

  // ───────────────────────── POST ─────────────────────────
  describe('POST /api/metodos-pago', () => {
    it('debe crear un método de pago correctamente', async () => {
      const res = await request(app)
        .post('/api/metodos-pago')
        .send({
          nombre: 'Efectivo',
          descripcion: 'Pago en efectivo'
        });
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id_metodo_pago');
      expect(res.body.data.nombre).toBe('Efectivo');
      expect(res.body.data.descripcion).toBe('Pago en efectivo');
      expect(res.body.data.estado).toBe(true);
      metodoId = res.body.data.id_metodo_pago;
    });

    it('debe rechazar nombre duplicado', async () => {
      const res = await request(app)
        .post('/api/metodos-pago')
        .send({
          nombre: 'Efectivo',
          descripcion: 'Otro efectivo'
        });
      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar sin nombre', async () => {
      const res = await request(app)
        .post('/api/metodos-pago')
        .send({
          descripcion: 'Sin nombre'
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('debe crear un segundo método de pago', async () => {
      const res = await request(app)
        .post('/api/metodos-pago')
        .send({
          nombre: 'Tarjeta de Crédito',
          descripcion: 'Pago con tarjeta Visa/Mastercard'
        });
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
    });
  });

  // ───────────────────────── GET all ─────────────────────────
  describe('GET /api/metodos-pago', () => {
    it('debe listar métodos de pago', async () => {
      const res = await request(app).get('/api/metodos-pago');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(2);
    });
  });

  // ───────────────────────── GET by id ─────────────────────────
  describe('GET /api/metodos-pago/:id', () => {
    it('debe obtener un método de pago por ID', async () => {
      const res = await request(app).get(`/api/metodos-pago/${metodoId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id_metodo_pago).toBe(metodoId);
      expect(res.body.data.nombre).toBe('Efectivo');
    });

    it('debe retornar 404 para ID inexistente', async () => {
      const res = await request(app).get('/api/metodos-pago/999999');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('debe retornar 400 para ID inválido', async () => {
      const res = await request(app).get('/api/metodos-pago/abc');
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  // ───────────────────────── PUT ─────────────────────────
  describe('PUT /api/metodos-pago/:id', () => {
    it('permite editar solo la descripción y conserva el nombre', async () => {
      const url = `/api/metodos-pago/${metodoId}`;
      const original = await request(app).get(url).expect(200);
      const res = await request(app).put(url).send({ descripcion: 'Descripción de prueba' }).expect(200);
      expect(res.body.data).toEqual(expect.objectContaining({
        nombre: original.body.data.nombre, descripcion: 'Descripción de prueba'
      }));
    });

    it('debe actualizar un método de pago', async () => {
      const res = await request(app)
        .put(`/api/metodos-pago/${metodoId}`)
        .send({
          nombre: 'Efectivo USD',
          descripcion: 'Pago en efectivo en dólares'
        });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.nombre).toBe('Efectivo USD');
      expect(res.body.data.descripcion).toBe('Pago en efectivo en dólares');
    });

    it('debe retornar 404 para ID inexistente', async () => {
      const res = await request(app)
        .put('/api/metodos-pago/999999')
        .send({ nombre: 'No Existe' });
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar nombre duplicado al actualizar', async () => {
      // Try to update to an existing name
      const res = await request(app)
        .put(`/api/metodos-pago/${metodoId}`)
        .send({ nombre: 'Tarjeta de Crédito' });
      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });
  });

  // ───────────────────────── DELETE ─────────────────────────
  describe('DELETE /api/metodos-pago/:id', () => {
    it('debe desactivar un método de pago (eliminación lógica)', async () => {
      const res = await request(app).delete(`/api/metodos-pago/${metodoId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify the method is now inactive
      const check = await request(app).get(`/api/metodos-pago/${metodoId}`);
      expect(check.body.data.estado).toBe(false);
    });

    it('debe retornar 404 para ID inexistente', async () => {
      const res = await request(app).delete('/api/metodos-pago/999999');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });
});
