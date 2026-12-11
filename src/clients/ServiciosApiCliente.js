const config = require('../config/env');
const AppError = require('../errors/AppError');

/**
 * Cliente HTTP hacia srv-servicios. Reportes NO se conecta a la base de datos:
 * pide los datos por HTTP(S) reenviando el token del usuario.
 * Si srv-servicios no responde -> 503; si responde con error 5xx -> 502.
 */
class ServiciosApiCliente {
  #url;
  #timeoutMs;

  constructor({ url = config.servicios.url, timeoutMs = config.servicios.timeoutMs } = {}) {
    this.#url = url;
    this.#timeoutMs = timeoutMs;
  }

  obtenerFactura(id, token) {
    return this.#get(`/api/facturas/${id}`, token);
  }

  obtenerCliente(id, token) {
    return this.#get(`/api/clientes/${id}`, token);
  }

  obtenerConsumosDeServicio(servicioId, token) {
    return this.#get(`/api/consumos/servicio/${servicioId}`, token);
  }

  listarPqrs(token) {
    return this.#get('/api/pqrs', token);
  }

  async #get(ruta, token) {
    let respuesta;
    try {
      respuesta = await fetch(`${this.#url}${ruta}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(this.#timeoutMs),
      });
    } catch (error) {
      const causa = error.name === 'TimeoutError' ? 'tiempo de espera agotado' : error.message;
      console.error(`[srv-servicios] Sin respuesta en ${ruta}: ${causa}`);
      throw AppError.servicioNoDisponible('El microservicio de servicios públicos no responde. Intente en un momento.');
    }

    const datos = await respuesta.json().catch(() => null);
    if (respuesta.ok) return datos;

    // Errores esperados: se devuelve el mismo código con el mensaje de srv-servicios.
    if ([400, 401, 404].includes(respuesta.status)) {
      throw new AppError(datos?.error || 'Error en la solicitud a servicios públicos', respuesta.status);
    }
    console.error(`[srv-servicios] ${ruta} respondió ${respuesta.status}:`, datos?.error);
    throw new AppError('El microservicio de servicios públicos respondió con un error', 502);
  }
}

module.exports = ServiciosApiCliente;
