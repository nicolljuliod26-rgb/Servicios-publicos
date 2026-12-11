const { Router } = require('express');
const verificarToken = require('../middleware/verificarToken');
const ReporteController = require('../controllers/ReporteController');

const router = Router();
const controlador = new ReporteController();

router.use(verificarToken);

router.get('/factura/:facturaId', controlador.factura);
router.get('/consumos/:clienteId', controlador.consumos);
router.get('/pqrs', controlador.pqrs);

module.exports = router;
