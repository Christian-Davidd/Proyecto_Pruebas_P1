const request = require('supertest');
const app = require('../src/app');

const cliente = { nombre: 'Ana', apellido: 'Pérez', cedula: '0990000001' };
const plato = { nombre: 'Sopa', categoria: 'Entrada', precio: 5 };

test.each([
  ['post', 'clientes', {
    ...cliente, nombre: 'a'.repeat(101), apellido: 'a'.repeat(101),
    telefono: '1'.repeat(16), direccion: 'a'.repeat(201), correo: 123
  }, ['nombre no debe superar 100', 'apellido no debe superar 100', 'teléfono no debe superar 15',
    'dirección no debe superar 200', 'correo debe ser texto']],
  ['post', 'clientes', { ...cliente, correo: 'a'.repeat(121) }, ['correo no debe superar 120']],
  ['put', 'clientes/1', { nombre: ' ', apellido: null, cedula: 123, telefono: 123, direccion: [] },
    ['nombre no puede estar vacío', 'apellido no puede estar vacío', 'cédula debe tener exactamente 10',
      'teléfono no debe superar 15', 'dirección no debe superar 200']],
  ['put', 'clientes/1', { nombre: 'a'.repeat(101), apellido: 'a'.repeat(101) },
    ['nombre no debe superar 100', 'apellido no debe superar 100']],
  ['post', 'platos', { ...plato, nombre: 'a'.repeat(101), categoria: 'a'.repeat(51), descripcion: 123 },
    ['nombre no debe superar 100', 'categoría no debe superar 50', 'descripción debe ser texto']],
  ['put', 'platos/1', { nombre: ' ', categoria: ' ', descripcion: false, disponibilidad: 'sí' },
    ['nombre no puede estar vacío', 'categoría no puede estar vacía', 'descripción debe ser texto',
      'disponibilidad debe ser true o false']],
  ['put', 'platos/1', { nombre: 'a'.repeat(101), categoria: 'a'.repeat(51), descripcion: 'Válida' },
    ['nombre no debe superar 100', 'categoría no debe superar 50']],
  ['put', 'platos/1', { categoria: 123, descripcion: null }, ['categoría no puede estar vacía']],
  ['put', 'platos/1', { descripcion: '', disponibilidad: 'true' }, ['disponibilidad debe ser true o false']],
  ['post', 'metodos-pago', { nombre: 'a'.repeat(51), descripcion: 'a'.repeat(201) },
    ['nombre no debe superar 50', 'descripción no debe superar 200']],
  ['post', 'metodos-pago', { nombre: 'Efectivo', descripcion: 123 }, ['descripción debe ser texto']],
  ['put', 'metodos-pago/1', { nombre: '', descripcion: 'a'.repeat(201), estado: 'true' },
    ['nombre no puede estar vacío', 'descripción no debe superar 200', 'estado debe ser true o false']],
  ['put', 'metodos-pago/1', { nombre: 'a'.repeat(51), descripcion: 123 },
    ['nombre no debe superar 50', 'descripción debe ser texto']],
  ['put', 'facturas/1', { id_cliente: 0, id_metodo_pago: -1, detalles: [{ id_plato: 0, cantidad: 1 }] },
    ['id_cliente debe ser un número entero positivo', 'id_metodo_pago debe ser un número entero positivo',
      'id_plato inválido']]
])('%s /api/%s valida los campos del cuerpo', async (metodo, ruta, cuerpo, mensajes) => {
  const res = await request(app)[metodo](`/api/${ruta}`).send(cuerpo).expect(400);
  expect(res.body.success).toBe(false);
  for (const mensaje of mensajes) {
    expect(res.body.error).toContain(mensaje);
  }
});
