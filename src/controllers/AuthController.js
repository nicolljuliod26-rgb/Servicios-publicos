const AppError = require('../errors/AppError');
const AuthService = require('../services/AuthService');
const config = require('../config/env');

/**
 * Controlador: traduce HTTP <-> service. No contiene SQL ni reglas de negocio.
 * Los métodos son funciones flecha para conservar `this` al pasarlos a Express.
 */
class AuthController {
  #servicio;

  constructor(servicio = new AuthService()) {
    this.#servicio = servicio;
  }

  // GET /api/auth/google
  iniciarGoogle = async (req, res, next) => {
    try {
      const urlGoogle = await this.#servicio.iniciarFlujo();
      res.redirect(302, urlGoogle);
    } catch (error) {
      next(error);
    }
  };

  // GET /api/auth/google/callback?code=...&state=...  (o ?error=access_denied)
  callbackGoogle = async (req, res) => {
    try {
      const codigo = await this.#servicio.procesarCallback({
        code: req.query.code,
        state: req.query.state,
        error: req.query.error,
      });
      // Solo viaja el código de un solo uso. El JWT NUNCA va en la URL.
      res.redirect(302, this.#servicio.construirRedireccion({ codigo }));
    } catch (error) {
      // Es una navegación del navegador: se regresa a la app con un error legible.
      const esConocido = error instanceof AppError;
      if (!esConocido || error.status >= 500) {
        console.error('[auth] Error en el callback de Google:', error);
      }
      res.redirect(302, this.#servicio.construirRedireccion({
        error: esConocido && error.codigo ? error.codigo : 'error_interno',
        mensaje: esConocido ? error.message : 'No se pudo completar el inicio de sesión',
      }));
    }
  };

  // POST /api/auth/oauth/token   body: { "codigo": "..." }
  canjearCodigo = async (req, res, next) => {
    try {
      const resultado = await this.#servicio.canjearCodigo(req.body?.codigo);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  };

  // GET /api/auth/oauth/resultado?codigo=...   (para probar sin el frontend)
  mostrarResultado = (req, res) => {
    const { codigo, error, mensaje } = req.query;
    if (error) {
      return res.status(401).json({ error: mensaje || 'El inicio de sesión no se completó', codigo: error });
    }
    if (typeof codigo !== 'string' || codigo.trim() === '') {
      return res.status(400).json({ error: 'No se recibió ningún código', campo: 'codigo' });
    }
    return res.status(200).json({
      mensaje: 'Código de un solo uso recibido. Cámbielo por el JWT antes de que venza.',
      codigo,
      venceEnMinutos: config.codigoExpiraMinutos,
      siguientePaso: {
        metodo: 'POST',
        ruta: '/api/auth/oauth/token',
        cuerpo: { codigo },
      },
    });
  };

  // GET /api/auth/perfil   (requiere token)
  perfil = async (req, res, next) => {
    try {
      const perfil = await this.#servicio.obtenerPerfil(req.usuario.id);
      res.status(200).json(perfil);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = AuthController;
