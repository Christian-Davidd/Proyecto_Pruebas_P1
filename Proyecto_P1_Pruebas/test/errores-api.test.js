const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/config/database');

const cliente = { nombre: 'Ana', apellido: 'Pérez', cedula: '0990000001', correo: 'ana@example.test' };
const metodoPago = { nombre: 'Transferencia' };
const plato = { nombre: 'Sopa', categoria: 'Entrada', precio: 5 };
const errorInterno = { success: false, error: 'Error interno del servidor' };

afterEach(() => jest.restoreAllMocks());

describe.each(['clientes', 'metodos-pago', 'platos', 'facturas'])('/api/%s', (recurso) => {
  test.each([
    ['get', ''],
    ['get', '/1'],
    ['delete', '/1']
  ])('responde 500 al fallar PostgreSQL en %s %s', async (metodo, sufijo) => {
    jest.spyOn(pool, 'query').mockRejectedValueOnce(new Error('Desconexión de PostgreSQL'));
    await request(app)[metodo](`/api/${recurso}${sufijo}`).expect(500, errorInterno);
  });
});

describe.each([
  ['clientes', cliente, 'Dato duplicado encontrado', 2],
  ['metodos-pago', metodoPago, 'El nombre del método de pago ya existe', 1],
  ['platos', plato, 'Dato duplicado encontrado', 0]
])('/api/%s al guardar', (recurso, cuerpo, mensajeDuplicado, consultasPrevias) => {
  test.each([['post', ''], ['put', '/1']])('oculta el error de PostgreSQL en %s %s', async (metodo, sufijo) => {
    jest.spyOn(pool, 'query').mockRejectedValueOnce(new Error('Desconexión de PostgreSQL'));
    await request(app)[metodo](`/api/${recurso}${sufijo}`).send(cuerpo).expect(500, errorInterno);
  });

  test('responde 409 si PostgreSQL encuentra un duplicado al insertar', async () => {
    const consulta = jest.spyOn(pool, 'query');
    for (let paso = 0; paso < consultasPrevias; paso++) {
      consulta.mockResolvedValueOnce({ rows: [] });
    }
    consulta.mockRejectedValueOnce(Object.assign(new Error('Valor duplicado'), { code: '23505' }));
    await request(app).post(`/api/${recurso}`).send(cuerpo)
      .expect(409, { success: false, error: mensajeDuplicado });
    expect(consulta).toHaveBeenLastCalledWith(expect.stringMatching(/^INSERT INTO/), expect.any(Array));
  });

  test('responde 409 si PostgreSQL encuentra un duplicado al actualizar', async () => {
    const consulta = jest.spyOn(pool, 'query').mockResolvedValueOnce({ rows: [{}] });
    for (let paso = 0; paso < consultasPrevias; paso++) {
      consulta.mockResolvedValueOnce({ rows: [] });
    }
    consulta.mockRejectedValueOnce(Object.assign(new Error('Valor duplicado'), { code: '23505' }));
    await request(app).put(`/api/${recurso}/1`).send(cuerpo)
      .expect(409, { success: false, error: mensajeDuplicado });
    expect(consulta).toHaveBeenLastCalledWith(expect.stringMatching(/^UPDATE/), expect.any(Array));
  });
});

describe('Transacciones de facturas', () => {
  test.each([
    ['post', '', null],
    ['put', '/1', { id_factura: 1, estado: 'EMITIDA' }]
  ])('revierte la transacción y libera su conexión al fallar %s %s', async (metodo, sufijo, factura) => {
    const query = jest.fn()
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ rows: [factura || { id_cliente: 1 }] })
      .mockResolvedValueOnce({ rows: [{ id_metodo_pago: 1 }] })
      .mockResolvedValueOnce({ rows: [{ id_plato: 1, nombre: 'Sopa', precio: '5.00' }] })
      .mockRejectedValueOnce(new Error('Falló la escritura'))
      .mockResolvedValueOnce({});

    const release = jest.fn();
    jest.spyOn(pool, 'connect').mockResolvedValueOnce({ query, release });
    const cuerpo = {
      ...(factura ? {} : { id_cliente: 1 }),
      id_metodo_pago: 1,
      detalles: [{ id_plato: 1, cantidad: 1 }]
    };
    await request(app)[metodo](`/api/facturas${sufijo}`).send(cuerpo).expect(500, errorInterno);
    expect(query).toHaveBeenNthCalledWith(1, 'BEGIN');
    expect(query.mock.calls[4][0]).toMatch(factura ? /^UPDATE factura/ : /^INSERT INTO factura/);
    expect(query).toHaveBeenLastCalledWith('ROLLBACK');
    expect(release).toHaveBeenCalledTimes(1);
  });
});
