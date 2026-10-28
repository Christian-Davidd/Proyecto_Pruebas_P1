const { pool, verificarConexion } = require('../src/config/database');

describe('Pruebas de Configuración - Base de Datos (database.js)', () => {

    let spyConsoleError;
    let spyConsoleLog;

    beforeEach(() => {
        // Silencia los console.log y console.error de database.js en los tests
        spyConsoleLog = jest.spyOn(console, 'log').mockImplementation(() => { });
        spyConsoleError = jest.spyOn(console, 'error').mockImplementation(() => { });
    });

    afterEach(() => {
        spyConsoleLog.mockRestore();
        spyConsoleError.mockRestore();
    });

    it('debe verificar la conexión exitosa a PostgreSQL (retorna true)', async () => {
        const resultado = await verificarConexion();
        expect(resultado).toBe(true);
    });

    it('debe capturar el error y retornar false si la conexión falla', async () => {
        const spy = jest.spyOn(pool, 'connect').mockRejectedValueOnce(new Error('Fallo simulado de conexión'));

        const resultado = await verificarConexion();
        expect(resultado).toBe(false);

        spy.mockRestore();
    });
});