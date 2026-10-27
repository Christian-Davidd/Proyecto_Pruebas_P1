const router = require('express').Router();
const controlador = require('../controllers/metodoPago.controller');
const { validarCrearMetodoPago, validarActualizarMetodoPago, validarId } = require('../validators/metodoPago.validator');

router.get('/', controlador.obtenerMetodosPago);
router.get('/:id', validarId, controlador.obtenerMetodoPagoPorId);
router.post('/', validarCrearMetodoPago, controlador.crearMetodoPago);
router.put('/:id', validarId, validarActualizarMetodoPago, controlador.actualizarMetodoPago);
router.delete('/:id', validarId, controlador.eliminarMetodoPago);

module.exports = router;
