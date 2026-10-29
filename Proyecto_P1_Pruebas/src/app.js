const express = require('express');
const clienteRoutes = require('./routes/cliente.routes');
const platoRoutes = require('./routes/plato.routes');
const facturaRoutes = require('./routes/factura.routes');
const metodoPagoRoutes = require('./routes/metodoPago.routes');
const manejarError = require('./middlewares/error.middleware');
const rutaNoEncontrada = require('./middlewares/notFound.middleware');

const app = express();
app.disable('x-powered-by');

app.use(express.json());

app.get('/', (req, res) => {
  res.json({ success: true, data: { mensaje: 'API de Restaurante activa' } });
});

app.use('/api/clientes', clienteRoutes);
app.use('/api/platos', platoRoutes);
app.use('/api/facturas', facturaRoutes);
app.use('/api/metodos-pago', metodoPagoRoutes);

app.use(rutaNoEncontrada);
app.use(manejarError);

module.exports = app;
