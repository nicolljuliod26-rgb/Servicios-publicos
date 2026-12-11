const config = require('../config/env');
const AppError = require('../errors/AppError');

const URL_AUTORIZACION = 'https://accounts.google.com/o/oauth2/v2/auth';
const URL_TOKEN = 'https://oauth2.googleapis.com/token';
const URL_USERINFO = 'https://openidconnect.googleapis.com/v1/userinfo';
const TIEMPO_ESPERA_MS = 10000;

/**
 * PATRÓN ADAPTER
 * Problema: Google responde con su propio formato (sub, email, email_verified,
 * picture...). Si ese formato se usara en todo el servicio, cambiar de proveedor
 * o de versión obligaría a tocar muchos archivos.
 * Solución: este adaptador habla con Google y entrega un objeto con nombres del
 * dominio: { googleId, correo, correoVerificado, nombre, fotoUrl }.
 */
class GoogleOAuthAdapter {
  construirUrlAutorizacion(state) {
    const parametros = new URLSearchParams({
      client_id: config.google.clientId,
      redirect_uri: config.google.redirectUri,
      response_type: 'code',
      scope: 'openid email profile', // solo lo necesario
      state,
      prompt: 'select_account',
    });
    return `${URL_AUTORIZACION}?${parametros.toString()}`;
  }

  /** Cambia el "authorization code" de Google por un access token (servidor a servidor). */
  async intercambiarCodigo(codigoGoogle) {
    let respuesta;
    try {
      respuesta = await fetch(URL_TOKEN, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: codigoGoogle,
          client_id: config.google.clientId,
          client_secret: config.google.clientSecret,
          redirect_uri: config.google.redirectUri,
          grant_type: 'authorization_code',
        }),
        signal: AbortSignal.timeout(TIEMPO_ESPERA_MS),
      });
    } catch (error) {
      console.error('[google] No se pudo contactar el endpoint de token:', error.message);
      throw AppError.servicioNoDisponible('Google no respondió. Intente de nuevo.', 'google_no_disponible');
    }

    const datos = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok || !datos.access_token) {
      // Se registra el detalle en el servidor, nunca se envía al cliente.
      console.error('[google] Error al intercambiar el código:', respuesta.status, datos.error, datos.error_description);
      throw AppError.noAutorizado('Google rechazó el código de autorización', 'codigo_google_invalido');
    }
    return datos.access_token;
  }

  async obtenerPerfil(accessToken) {
    let respuesta;
    try {
      respuesta = await fetch(URL_USERINFO, {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(TIEMPO_ESPERA_MS),
      });
    } catch (error) {
      console.error('[google] No se pudo consultar el perfil:', error.message);
      throw AppError.servicioNoDisponible('Google no respondió. Intente de nuevo.', 'google_no_disponible');
    }
    if (!respuesta.ok) {
      console.error('[google] userinfo respondió', respuesta.status);
      throw AppError.noAutorizado('No se pudo leer el perfil de Google', 'perfil_no_disponible');
    }
    const datos = await respuesta.json();
    return this.#adaptarPerfil(datos);
  }

  #adaptarPerfil(datosGoogle) {
    return {
      googleId: datosGoogle.sub ?? null,
      correo: datosGoogle.email ?? null,
      correoVerificado: datosGoogle.email_verified === true,
      nombre: datosGoogle.name ?? null,
      fotoUrl: datosGoogle.picture ?? null,
    };
  }
}

module.exports = GoogleOAuthAdapter;
