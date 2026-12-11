const crypto = require('node:crypto');
const config = require('../config/env');
const AppError = require('../errors/AppError');
const Cuenta = require('../models/Cuenta');
const CuentaRepository = require('../repositories/CuentaRepository');
const OAuthRepository = require('../repositories/OAuthRepository');
const GoogleOAuthAdapter = require('./GoogleOAuthAdapter');
const TokenService = require('./TokenService');
const { validarCodigoUnico, validarIdPositivo } = require('../utils/validaciones');

/**
 * Lógica del inicio de sesión con Google (flujo Authorization Code).
 *
 *  1. iniciarFlujo        -> genera `state`, lo guarda y devuelve la URL de Google.
 *  2. procesarCallback    -> valida `state`, cambia el code por el perfil de Google,
 *                            crea o reutiliza la cuenta y emite un código de un solo uso.
 *  3. canjearCodigo       -> el cliente entrega ese código y recibe el JWT.
 */
class AuthService {
  #cuentas;
  #oauth;
  #google;
  #tokens;

  constructor({
    cuentas = new CuentaRepository(),
    oauth = new OAuthRepository(),
    google = new GoogleOAuthAdapter(),
    tokens = new TokenService(),
  } = {}) {
    this.#cuentas = cuentas;
    this.#oauth = oauth;
    this.#google = google;
    this.#tokens = tokens;
  }

  async iniciarFlujo() {
    const state = crypto.randomBytes(24).toString('hex');
    await this.#oauth.limpiarVencidos();
    await this.#oauth.guardarEstado(state, config.stateExpiraMinutos);
    return this.#google.construirUrlAutorizacion(state);
  }

  async procesarCallback({ code, state, error }) {
    if (error) {
      // access_denied = la persona canceló en la pantalla de Google.
      const mensaje = error === 'access_denied'
        ? 'Cancelaste el inicio de sesión con Google'
        : 'Google no completó el inicio de sesión';
      throw AppError.noAutorizado(mensaje, error === 'access_denied' ? 'cancelado' : 'error_google');
    }
    if (typeof state !== 'string' || state.length === 0 || state.length > 100) {
      throw AppError.noAutorizado('Falta el parámetro state', 'estado_invalido');
    }
    if (!(await this.#oauth.consumirEstado(state))) {
      throw AppError.noAutorizado('El parámetro state no es válido o venció. Inicia sesión de nuevo.', 'estado_invalido');
    }
    if (typeof code !== 'string' || code.length === 0) {
      throw AppError.noAutorizado('Google no envió el código de autorización', 'sin_codigo');
    }

    const accessToken = await this.#google.intercambiarCodigo(code);
    const perfil = await this.#google.obtenerPerfil(accessToken);

    if (!perfil.correo) {
      throw AppError.noAutorizado('Google no entregó un correo para esta cuenta', 'sin_correo');
    }
    if (!perfil.correoVerificado) {
      throw AppError.noAutorizado('El correo de Google no está verificado', 'correo_no_verificado');
    }

    const nuevaCuenta = new Cuenta({
      correo: perfil.correo,
      nombre: perfil.nombre,
      fotoUrl: perfil.fotoUrl,
      googleId: perfil.googleId,
    });
    const { cuenta, creada } = await this.#cuentas.crearOReutilizarPorCorreo(nuevaCuenta);
    console.info(`[auth] Ingreso de ${cuenta.correo} (${creada ? 'cuenta nueva' : 'cuenta existente'})`);

    const codigo = crypto.randomBytes(32).toString('hex');
    await this.#oauth.guardarCodigo(codigo, cuenta.id, config.codigoExpiraMinutos);
    return codigo;
  }

  async canjearCodigo(codigoRecibido) {
    const codigo = validarCodigoUnico(codigoRecibido);
    const cuentaId = await this.#oauth.consumirCodigo(codigo);
    if (!cuentaId) {
      throw AppError.noAutorizado('El código es inválido, ya se usó o venció');
    }
    const cuenta = await this.#cuentas.buscarPorId(cuentaId);
    if (!cuenta) {
      throw AppError.noAutorizado('La cuenta asociada al código no existe');
    }
    const { token, expiraEn } = this.#tokens.firmar(cuenta);
    return { token, tipo: 'Bearer', expiraEn, cuenta: cuenta.aPerfilPublico() };
  }

  async obtenerPerfil(cuentaId) {
    const id = validarIdPositivo(cuentaId);
    const cuenta = await this.#cuentas.buscarPorId(id);
    if (!cuenta) throw AppError.noEncontrado('La cuenta no existe');
    return cuenta.aPerfilPublico();
  }

  /** Arma la URL de regreso al frontend (APP_REDIRECT_URL) con el código o con el error. */
  construirRedireccion(parametros) {
    const url = new URL(config.appRedirectUrl);
    for (const [clave, valor] of Object.entries(parametros)) {
      url.searchParams.set(clave, valor);
    }
    return url.toString();
  }
}

module.exports = AuthService;
