const request = require('supertest');
const app = require('../src/app');
const manejarError = require('../src/middlewares/error.middleware');

describe('Pruebas de Middlewares', () => {

    let spyConsole;
    beforeEach(() => {
        // Silencia console.error para que la terminal salga limpia
        spyConsole = jest.spyOn(console, 'error').mockImplementation(() => { });
    });

    afterEach(() => {
        spyConsole.mockRestore();
    });

    // 1. Cubre el 100% de notFound.middleware.js
    it('debe responder con 404 al consultar una ruta que no existe', async () => {
        const res = await request(app).get('/api/ruta-que-no-existe-xyz');
        expect(res.status).toBe(404);
        expect(res.body.success).toBe(false);
        expect(res.body.error).toMatch(/no encontrada/i);
    });

    // 2. Cubre el 100% de error.middleware.js
    it('debe responder con status 500 y formato estándar ante un error', () => {
        const err = new Error('Error fatal simulado');
        const req = {};
        const res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };
        const next = jest.fn();

        manejarError(err, req, res, next);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                success: false,
                error: 'Error interno del servidor'
            })
        );
    });

});