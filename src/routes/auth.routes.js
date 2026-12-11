const { Router } = require('express');
const AuthController = require('../controllers/AuthController');
const verificarToken = require('../middleware/verificarToken');

const router = Router();
const controlador = new AuthController();

router.get('/google', controlador.iniciarGoogle);
router.get('/google/callback', controlador.callbackGoogle);
router.post('/oauth/token', controlador.canjearCodigo);
router.get('/oauth/resultado', controlador.mostrarResultado);
router.get('/perfil', verificarToken, controlador.perfil);

module.exports = router;
