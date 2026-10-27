const router = require('express').Router();
const controlador = require('../controllers/factura.controller');
const { validarCrearFactura, validarActualizarFactura, validarId } = require('../validators/factura.validator');

router.get('/', controlador.obtenerFacturas);
router.get('/:id', validarId, controlador.obtenerFacturaPorId);
router.post('/', validarCrearFactura, controlador.crearFactura);
router.put('/:id', validarId, validarActualizarFactura, controlador.actualizarFactura);
router.delete('/:id', validarId, controlador.eliminarFactura);

module.exports = router;
