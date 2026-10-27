const router = require('express').Router();
const controlador = require('../controllers/cliente.controller');
const { validarCrearCliente, validarActualizarCliente, validarId } = require('../validators/cliente.validator');

router.get('/', controlador.obtenerClientes);
router.get('/:id', validarId, controlador.obtenerClientePorId);
router.post('/', validarCrearCliente, controlador.crearCliente);
router.put('/:id', validarId, validarActualizarCliente, controlador.actualizarCliente);
router.delete('/:id', validarId, controlador.eliminarCliente);

module.exports = router;
