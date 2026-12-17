const request = require('supertest');
const session = require('express-session');
const { randomBytes, randomUUID, scryptSync } = require('node:crypto');
const app = require('../src/app');
const crearPanel = require('../src/panel');
const { pool } = require('../src/config/database');

const credenciales = { usuario: `jest-${randomUUID()}`, clave: randomUUID() };
let panel;

beforeAll(async () => {
  panel = await crearPanel(app);
  const sal = randomBytes(16);
  const hash = scryptSync(credenciales.clave, sal, 32, {
    N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024
  });
  await pool.query(
    'INSERT INTO usuario (usuario, sal, contrasena_hash) VALUES ($1, $2, $3)',
    [credenciales.usuario, sal, hash]
  );
});

afterEach(() => jest.restoreAllMocks());

afterAll(async () => {
  try {
    await pool.query('DELETE FROM usuario WHERE usuario = $1', [credenciales.usuario]);
  } finally {
    await pool.end();
  }
});

test('sirve el HTML y sus recursos, y conserva la respuesta JSON en la raíz', async () => {
  const cliente = request(panel);
  const html = await cliente.get('/').set('Accept', 'text/html').expect('Content-Type', /html/).expect(200);
  expect(html.text).toContain('src="/app.js"');
  expect(html.text).toContain('href="/estilos.css"');
  await cliente.get('/app.js').expect('Content-Type', /javascript/).expect(200);
  await cliente.get('/estilos.css').expect('Content-Type', /css/).expect(200);
  const api = { success: true, data: { mensaje: 'API de Restaurante activa' } };
  await cliente.get('/').expect(200, api);
  await cliente.get('/').set('Accept', 'application/json').expect(200, api);
});

test.each([
  ['sin cuerpo', undefined],
  ['usuario no textual', { usuario: 123, clave: 'clave' }],
  ['usuario en blanco', { usuario: '   ', clave: 'clave' }],
  ['contraseña no textual', { usuario: 'cuenta', clave: 123 }],
  ['contraseña en blanco', { usuario: 'cuenta', clave: '   ' }]
])('rechaza el inicio de sesión %s', async (_, datos) => {
  const login = request(panel).post('/sesion');
  if (datos) login.send(datos);
  await login.expect(400, { error: 'Completa el usuario y la contraseña.' });
});

test.each([
  ['contraseña incorrecta', { ...credenciales, clave: 'distinta' }],
  ['usuario inexistente', { ...credenciales, usuario: 'jest-' + randomUUID() }]
])('devuelve el mismo mensaje para %s', async (_, datos) => {
  const res = await request(panel).post('/sesion').send(datos)
    .expect(401, { error: 'Usuario o contraseña incorrectos.' });
  expect(res.headers['set-cookie']).toBeUndefined();
});

test('abre una sesión desde PostgreSQL, autoriza la API y cierra esa sesión', async () => {
  const cliente = request.agent(panel);
  await cliente.get('/api/metodos-pago').expect(401, {
    success: false, error: 'Inicia sesión para continuar'
  });
  const res = await cliente.post('/sesion')
    .send({ ...credenciales, usuario: `  ${credenciales.usuario}  ` })
    .expect(200, { data: credenciales.usuario });
  expect(res.headers['set-cookie'][0]).toMatch(/^sazon\.sid=.+HttpOnly.*SameSite=Strict/i);
  const sesion = await cliente.get('/sesion').expect('Cache-Control', 'no-store').expect(200);
  expect(sesion.body.data.usuario).toBe(credenciales.usuario);
  await cliente.get('/api/metodos-pago').expect(200);
  await cliente.delete('/sesion').expect(200, { data: null });
  await cliente.get('/api/metodos-pago').expect(401);
});

test('devuelve la tasa de IVA configurada y usa 0.15 cuando falta', async () => {
  jest.replaceProperty(process, 'env', { ...process.env, IVA_RATE: '0.12' });
  await request(panel).get('/sesion').expect(200, { data: { iva: 0.12 } });
  delete process.env.IVA_RATE;
  await request(panel).get('/sesion').expect(200, { data: { iva: 0.15 } });
});

test('rechaza un JSON inválido en el login', async () => {
  await request(panel).post('/sesion').type('json').send('{')
    .expect(400, { error: 'La solicitud no es válida.' });
});

test('informa un fallo de la base sin exponer su mensaje', async () => {
  jest.spyOn(pool, 'query').mockRejectedValueOnce(new Error('Detalle de PostgreSQL'));
  await request(panel).post('/sesion').send(credenciales)
    .expect(500, { error: 'No se pudo completar la operación.' });
});

test.each([
  ['regenerar', session.Store.prototype, 'regenerate'],
  ['guardar', session.MemoryStore.prototype, 'set']
])('informa un fallo al %s la sesión y no autoriza al cliente', async (_, almacen, metodo) => {
  const cliente = request.agent(panel);
  jest.spyOn(almacen, metodo).mockImplementationOnce((...argumentos) => {
    argumentos.at(-1)(new Error('Fallo en el almacén de sesiones'));
  });
  await cliente.post('/sesion').send(credenciales)
    .expect(500, { error: 'No se pudo completar la operación.' });
  await cliente.get('/api/metodos-pago').expect(401);
});

test('informa un fallo al cerrar la sesión y permite volver a intentarlo', async () => {
  const cliente = request.agent(panel);
  await cliente.post('/sesion').send(credenciales).expect(200);
  jest.spyOn(session.MemoryStore.prototype, 'destroy').mockImplementationOnce((_, callback) => {
    callback(new Error('Fallo en el almacén de sesiones'));
  });
  await cliente.delete('/sesion').expect(500, { error: 'No se pudo completar la operación.' });
  await cliente.delete('/sesion').expect(200, { data: null });
  await cliente.get('/api/metodos-pago').expect(401);
});
