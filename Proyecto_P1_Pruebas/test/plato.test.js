const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/config/database');

describe('API de Platos', () => {
  let platoId;

  beforeAll(async () => {
    // Clean test data (respect FK order)
    await pool.query('DELETE FROM factura');
    await pool.query('DELETE FROM plato');
  });

  afterAll(async () => {
    await pool.query('DELETE FROM factura');
    await pool.query('DELETE FROM plato');
  });

  // ───────────────────────── POST ─────────────────────────
  describe('POST /api/platos', () => {
    it('debe crear un plato correctamente', async () => {
      const res = await request(app)
        .post('/api/platos')
        .send({
          nombre: 'Ceviche',
          descripcion: 'Ceviche de camarón ecuatoriano',
          precio: 12.50,
          categoria: 'Mariscos'
        });
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id_plato');
      expect(res.body.data.nombre).toBe('Ceviche');
      expect(parseFloat(res.body.data.precio)).toBe(12.50);
      expect(res.body.data.categoria).toBe('Mariscos');
      expect(res.body.data.disponibilidad).toBe(true);
      platoId = res.body.data.id_plato;
    });

    it('debe rechazar precio negativo', async () => {
      const res = await request(app)
        .post('/api/platos')
        .send({
          nombre: 'Plato Malo',
          descripcion: 'No debería crearse',
          precio: -5,
          categoria: 'Test'
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar precio cero', async () => {
      const res = await request(app)
        .post('/api/platos')
        .send({
          nombre: 'Plato Gratis',
          descripcion: 'No debería crearse',
          precio: 0,
          categoria: 'Test'
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar sin nombre', async () => {
      const res = await request(app)
        .post('/api/platos')
        .send({
          descripcion: 'Sin nombre',
          precio: 10,
          categoria: 'Test'
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar sin precio', async () => {
      const res = await request(app)
        .post('/api/platos')
        .send({
          nombre: 'Sin Precio',
          descripcion: 'No tiene precio',
          categoria: 'Test'
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('debe rechazar sin categoría', async () => {
      const res = await request(app)
        .post('/api/platos')
        .send({
          nombre: 'Sin Categoría',
          descripcion: 'No tiene categoría',
          precio: 10
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('debe crear más platos para pruebas de filtrado', async () => {
      const platos = [
        { nombre: 'Encebollado', descripcion: 'Sopa de pescado', precio: 5.00, categoria: 'Sopas' },
        { nombre: 'Arroz Marinero', descripcion: 'Arroz con mariscos', precio: 15.00, categoria: 'Mariscos' },
        { nombre: 'Sopa de Pollo', descripcion: 'Sopa tradicional', precio: 4.50, categoria: 'Sopas' }
      ];

      for (const plato of platos) {
        const res = await request(app).post('/api/platos').send(plato);
        expect(res.status).toBe(201);
      }
    });
  });

  // ───────────────────────── GET all + filters ─────────────────────────
  describe('GET /api/platos', () => {
    it('debe listar todos los platos', async () => {
      const res = await request(app).get('/api/platos');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(4);
    });

    it('debe filtrar por categoría', async () => {
      const res = await request(app).get('/api/platos?categoria=Mariscos');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      res.body.data.forEach(plato => {
        expect(plato.categoria).toBe('Mariscos');
      });
      expect(res.body.data.length).toBe(2);
    });

    it('debe filtrar por disponibilidad', async () => {
      const res = await request(app).get('/api/platos?disponibilidad=true');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      res.body.data.forEach(plato => {
        expect(plato.disponibilidad).toBe(true);
      });
    });

    it('debe filtrar por precio mínimo', async () => {
      const res = await request(app).get('/api/platos?precio_min=10');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      res.body.data.forEach(plato => {
        expect(parseFloat(plato.precio)).toBeGreaterThanOrEqual(10);
      });
    });

    it('debe filtrar por precio máximo', async () => {
      const res = await request(app).get('/api/platos?precio_max=6');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      res.body.data.forEach(plato => {
        expect(parseFloat(plato.precio)).toBeLessThanOrEqual(6);
      });
    });

    it('debe filtrar por rango de precio', async () => {
      const res = await request(app).get('/api/platos?precio_min=4&precio_max=6');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      res.body.data.forEach(plato => {
        const precio = parseFloat(plato.precio);
        expect(precio).toBeGreaterThanOrEqual(4);
        expect(precio).toBeLessThanOrEqual(6);
      });
    });
  });

  // ───────────────────────── GET by id ─────────────────────────
  describe('GET /api/platos/:id', () => {
    it('debe obtener un plato por ID', async () => {
      const res = await request(app).get(`/api/platos/${platoId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id_plato).toBe(platoId);
      expect(res.body.data.nombre).toBe('Ceviche');
    });

    it('debe retornar 404 para ID inexistente', async () => {
      const res = await request(app).get('/api/platos/999999');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('debe retornar 400 para ID inválido', async () => {
      const res = await request(app).get('/api/platos/abc');
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  // ───────────────────────── PUT ─────────────────────────
  describe('PUT /api/platos/:id', () => {
    it('debe actualizar un plato', async () => {
      const res = await request(app)
        .put(`/api/platos/${platoId}`)
        .send({
          nombre: 'Ceviche Especial',
          precio: 15.00
        });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.nombre).toBe('Ceviche Especial');
      expect(parseFloat(res.body.data.precio)).toBe(15.00);
    });

    it('debe rechazar precio negativo al actualizar', async () => {
      const res = await request(app)
        .put(`/api/platos/${platoId}`)
        .send({ precio: -10 });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('debe retornar 404 para ID inexistente', async () => {
      const res = await request(app)
        .put('/api/platos/999999')
        .send({ nombre: 'No Existe' });
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  // ───────────────────────── DELETE ─────────────────────────
  describe('DELETE /api/platos/:id', () => {
    it('debe desactivar un plato (eliminación lógica)', async () => {
      const res = await request(app).delete(`/api/platos/${platoId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify the plato is now unavailable
      const check = await request(app).get(`/api/platos/${platoId}`);
      expect(check.body.data.disponibilidad).toBe(false);
    });

    it('debe retornar 404 para ID inexistente', async () => {
      const res = await request(app).delete('/api/platos/999999');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });
});
