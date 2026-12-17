const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/config/database');

describe('API de Clientes', () => {
  let clienteId;

  beforeAll(async () => {
    // Clean test data (respect FK order)
    await pool.query('DELETE FROM factura');
    await pool.query('DELETE FROM cliente');
  });

  afterAll(async () => {
    await pool.query('DELETE FROM factura');
    await pool.query('DELETE FROM cliente');
  });

  // ───────────────────────── POST ─────────────────────────
  describe('POST /api/clientes', () => {
    it('debe crear un cliente correctamente', async () => {
      const res = await request(app).post('/api/clientes')
        .send({
          nombre: 'Juan',
          apellido: 'Pérez',
          cedula: '1234567890',
          telefono: '0991234567',
          correo: 'juan@test.com',
          direccion: 'Quito'
        });
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true); //si hubo una respuesta exitosa
      expect(res.body.data).toHaveProperty('id_cliente');
      expect(res.body.data.nombre).toBe('Juan');
      expect(res.body.data.apellido).toBe('Pérez');
      expect(res.body.data.cedula).toBe('1234567890');
      expect(res.body.data.telefono).toBe('0991234567');
      expect(res.body.data.correo).toBe('juan@test.com');
      expect(res.body.data.direccion).toBe('Quito');
      clienteId = res.body.data.id_cliente;
    });

    it('debe rechazar cédula duplicada', async () => {
      const res = await request(app)
        .post('/api/clientes')
        .send({
          nombre: 'Otro',
          apellido: 'Usuario',
          cedula: '1234567890',
          correo: 'otro@test.com'
        });
      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar correo duplicado', async () => {
      const res = await request(app)
        .post('/api/clientes')
        .send({
          nombre: 'Otro',
          apellido: 'Usuario',
          cedula: '0987654321',
          correo: 'juan@test.com'
        });
      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar sin nombre', async () => {
      const res = await request(app)
        .post('/api/clientes')
        .send({
          apellido: 'Usuario',
          cedula: '1111111111',
          correo: 'sinnom@test.com'
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar sin apellido', async () => {
      const res = await request(app)
        .post('/api/clientes')
        .send({
          nombre: 'Test',
          cedula: '2222222222',
          correo: 'sinape@test.com'
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar sin cédula', async () => {
      const res = await request(app)
        .post('/api/clientes')
        .send({
          nombre: 'Test',
          apellido: 'Usuario',
          correo: 'sinced@test.com'
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar cédula con formato inválido (menos de 10 dígitos)', async () => {
      const res = await request(app)
        .post('/api/clientes')
        .send({
          nombre: 'Test',
          apellido: 'Usuario',
          cedula: '12345',
          correo: 'shortced@test.com'
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar correo con formato inválido', async () => {
      const res = await request(app)
        .post('/api/clientes')
        .send({
          nombre: 'Test',
          apellido: 'Usuario',
          cedula: '3333333333',
          correo: 'correo-invalido'
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  // ───────────────────────── GET all ─────────────────────────
  describe('GET /api/clientes', () => {
    it('debe listar clientes', async () => {
      const res = await request(app).get('/api/clientes');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });
  });

  // ───────────────────────── GET by id ─────────────────────────
  describe('GET /api/clientes/:id', () => {
    it('debe obtener un cliente por ID', async () => {
      const res = await request(app).get(`/api/clientes/${clienteId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id_cliente).toBe(clienteId);
      expect(res.body.data.nombre).toBe('Juan');
    });

    it('debe retornar 404 para ID inexistente', async () => {
      const res = await request(app).get('/api/clientes/999999');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('debe retornar 400 para ID inválido', async () => {
      const res = await request(app).get('/api/clientes/abc');
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  // ───────────────────────── PUT ─────────────────────────
  describe('PUT /api/clientes/:id', () => {
    it('permite crear sin correo y actualizar con una cédula y correo disponibles', async () => {
      const creado = await request(app).post('/api/clientes').send({
        nombre: 'Ana', apellido: 'Loja', cedula: '3999999991'
      }).expect(201);
      expect(creado.body.data.correo).toBeNull();
      const actualizado = await request(app).put(`/api/clientes/${creado.body.data.id_cliente}`)
        .send({ cedula: '3999999992', correo: 'ana.loja@example.test' }).expect(200);
      expect(actualizado.body.data).toEqual(expect.objectContaining({
        cedula: '3999999992', correo: 'ana.loja@example.test'
      }));
    });

    it('rechaza asignar el correo de otro cliente', async () => {
      const creado = await request(app).post('/api/clientes').send({
        nombre: 'Luis', apellido: 'Vega', cedula: '3999999993', correo: 'luis.vega@example.test'
      }).expect(201);
      await request(app).put(`/api/clientes/${clienteId}`).send({ correo: creado.body.data.correo })
        .expect(409, { success: false, error: 'El correo ya está registrado' });
    });

    it('debe actualizar un cliente', async () => {
      const res = await request(app)
        .put(`/api/clientes/${clienteId}`)
        .send({
          nombre: 'Juan Carlos',
          apellido: 'Pérez López',
          telefono: '0997654321',
          direccion: 'Guayaquil'
        });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.nombre).toBe('Juan Carlos');
      expect(res.body.data.apellido).toBe('Pérez López');
    });

    it('debe retornar 404 para ID inexistente', async () => {
      const res = await request(app)
        .put('/api/clientes/999999')
        .send({ nombre: 'No Existe' });
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar cédula duplicada al actualizar', async () => {
      // Create a second client first
      const create = await request(app)
        .post('/api/clientes')
        .send({
          nombre: 'María',
          apellido: 'López',
          cedula: '5555555555',
          correo: 'maria@test.com'
        });
      const secondId = create.body.data.id_cliente;

      // Try to update second client with cedula of first client
      const res = await request(app)
        .put(`/api/clientes/${secondId}`)
        .send({ cedula: '1234567890' });
      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });
  });

  // ───────────────────────── DELETE ─────────────────────────
  describe('DELETE /api/clientes/:id', () => {
    it('debe desactivar un cliente (eliminación lógica)', async () => {
      const res = await request(app).delete(`/api/clientes/${clienteId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify the client is now inactive
      const check = await request(app).get(`/api/clientes/${clienteId}`);
      expect(check.body.data.estado).toBe(false);
    });

    it('debe retornar 404 para ID inexistente', async () => {
      const res = await request(app).delete('/api/clientes/999999');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });
});
