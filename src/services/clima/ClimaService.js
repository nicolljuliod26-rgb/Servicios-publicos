const config = require('../../config/env');
const OpenMeteoAdapter = require('./OpenMeteoAdapter');
const CircuitBreaker = require('./CircuitBreaker');

/**
 * Obtiene el dato de clima de una lectura SIN bloquear nunca la operación principal:
 * si Open-Meteo falla, se agota la cuota o el circuito está abierto,
 * registra el error en el log y devuelve null.
 */
class ClimaService {
  #adaptador;
  #circuito;

  constructor({
    adaptador = new OpenMeteoAdapter(),
    circuito = new CircuitBreaker({
      nombre: 'open-meteo',
      umbralFallos: config.clima.umbralFallos,
      esperaMs: config.clima.esperaMs,
    }),
  } = {}) {
    this.#adaptador = adaptador;
    this.#circuito = circuito;
  }

  async obtenerResumen(ciudad, fechaLectura) {
    try {
      return await this.#circuito.ejecutar(() => this.#adaptador.obtenerDatoClima(ciudad, fechaLectura));
    } catch (error) {
      const causa = error.name === 'TimeoutError' ? 'tiempo de espera agotado' : error.message;
      console.warn(`[clima] Sin dato de clima para ${ciudad} (${fechaLectura}): ${causa}`);
      return null;
    }
  }

  get estadoCircuito() {
    return this.#circuito.estado;
  }
}

module.exports = ClimaService;
