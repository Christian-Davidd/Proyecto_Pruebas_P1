const router = require('express').Router();
const controlador = require('../controllers/plato.controller');
const { validarCrearPlato, validarActualizarPlato, validarId } = require('../validators/plato.validator');

router.get('/', controlador.obtenerPlatos);
router.get('/:id', validarId, controlador.obtenerPlatoPorId);
router.post('/', validarCrearPlato, controlador.crearPlato);
router.put('/:id', validarId, validarActualizarPlato, controlador.actualizarPlato);
router.delete('/:id', validarId, controlador.eliminarPlato);

module.exports = router;
