const express = require('express');
const request = require('supertest');
const { cabecerasSeguridad, limitarIntentos } = require('../src/middlewares/seguridad.middleware');

afterEach(() => jest.restoreAllMocks());

test('protege la respuesta y envía HSTS solo por HTTPS', async () => {
  const app = express();
  app.set('trust proxy', 'loopback');
  app.use(cabecerasSeguridad);
  app.get('/', (req, res) => res.sendStatus(200));

  const http = await request(app).get('/')
    .expect('Content-Security-Policy', /frame-ancestors 'none'/)
    .expect('X-Frame-Options', 'DENY')
    .expect('X-Content-Type-Options', 'nosniff')
    .expect('Cache-Control', 'no-store')
    .expect(200);
  expect(http.headers['strict-transport-security']).toBeUndefined();
  await request(app).get('/').set('X-Forwarded-Proto', 'https')
    .expect('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
    .expect(200);
});

describe('Límite de intentos de inicio de sesión', () => {
  let cliente;
  let limite;

  beforeEach(() => {
    const app = express();
    limite = limitarIntentos({ maximo: 2, ventanaMs: 10000 });
    app.post('/sesion', limite, (req, res) => res.sendStatus(Number(req.query.estado)));
    cliente = estado => request(app).post('/sesion').query({ estado });
  });

  test('bloquea tras dos fallos y vuelve a permitir el acceso al expirar el plazo', async () => {
    const reloj = jest.spyOn(Date, 'now').mockReturnValue(1000);
    await cliente(401).expect(401);
    await cliente(401).expect(401);
    reloj.mockReturnValue(3500);
    await cliente(200).expect('Retry-After', '8').expect(429);
    reloj.mockReturnValue(11001);
    await cliente(200).expect(200);
  });

  test('ignora errores de validación y borra los fallos tras un acceso válido', async () => {
    await cliente(401).expect(401);
    await cliente(400).expect(400);
    await cliente(200).expect(200);
    await cliente(401).expect(401);
    await cliente(200).expect(200);
  });

  test('reiniciar elimina un bloqueo activo', async () => {
    await cliente(401).expect(401);
    await cliente(401).expect(401);
    await cliente(200).expect(429);
    limite.reiniciar();
    await cliente(200).expect(200);
  });
});
