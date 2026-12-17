jest.mock('../src/config/database', () => ({ verificarConexion: jest.fn() }));
jest.mock('../src/panel', () => jest.fn());

const app = require('../src/app');
const { verificarConexion } = require('../src/config/database');
const crearPanel = require('../src/panel');
const { ejecutar } = require('../src/server');

beforeEach(() => {
  jest.resetAllMocks();
  jest.replaceProperty(process, 'env', { ...process.env, PORT: '' });
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(process, 'exit').mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

test.each([
  ['', 3000],
  ['4100', '4100']
])('inicia el panel en el puerto configurado "%s"', async (configuracion, puerto) => {
  process.env.PORT = configuracion;
  const servidor = {};
  const listen = jest.fn((_, alEscuchar) => {
    alEscuchar();
    return servidor;
  });
  verificarConexion.mockResolvedValue(true);
  crearPanel.mockResolvedValue({ listen });

  await expect(ejecutar()).resolves.toBe(servidor);
  expect(crearPanel).toHaveBeenCalledWith(app);
  expect(listen).toHaveBeenCalledWith(puerto, expect.any(Function));
  expect(console.log).toHaveBeenCalledWith(`Restaurante en http://localhost:${puerto}`);
});

test('detiene el arranque si PostgreSQL no está disponible', async () => {
  verificarConexion.mockResolvedValue(false);
  await ejecutar();

  expect(crearPanel).not.toHaveBeenCalled();
  expect(console.error).toHaveBeenCalledWith(
    'Error al iniciar el servidor:', 'No se pudo conectar a PostgreSQL. Servidor no iniciado.'
  );
  expect(process.exit).toHaveBeenCalledWith(1);
});

test('informa un fallo al preparar el panel', async () => {
  verificarConexion.mockResolvedValue(true);
  crearPanel.mockRejectedValue(new Error('No se pudo preparar el panel'));
  await ejecutar();

  expect(console.error).toHaveBeenCalledWith('Error al iniciar el servidor:', 'No se pudo preparar el panel');
  expect(process.exit).toHaveBeenCalledWith(1);
});
