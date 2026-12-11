/**
 * PATRÓN CIRCUIT BREAKER
 * Problema: si Open-Meteo está caído, cada registro de consumo esperaría hasta el
 * tiempo límite antes de fallar, haciendo lenta la operación principal.
 * Solución: después de N fallos seguidos el circuito se ABRE y durante un tiempo
 * las llamadas fallan al instante (sin ir a la red). Pasado ese tiempo queda
 * SEMIABIERTO: se deja pasar una llamada de prueba; si funciona se CIERRA.
 *
 *   CERRADO --(N fallos)--> ABIERTO --(espera)--> SEMIABIERTO --(éxito)--> CERRADO
 *                                                       └--(fallo)--> ABIERTO
 */
class CircuitBreaker {
  static CERRADO = 'CERRADO';
  static ABIERTO = 'ABIERTO';
  static SEMIABIERTO = 'SEMIABIERTO';

  #nombre;
  #umbralFallos;
  #esperaMs;
  #estado = CircuitBreaker.CERRADO;
  #fallosSeguidos = 0;
  #abiertoDesde = 0;

  constructor({ nombre, umbralFallos = 3, esperaMs = 30000 }) {
    this.#nombre = nombre;
    this.#umbralFallos = umbralFallos;
    this.#esperaMs = esperaMs;
  }

  get estado() {
    return this.#estado;
  }

  async ejecutar(operacion) {
    if (this.#estado === CircuitBreaker.ABIERTO) {
      if (Date.now() - this.#abiertoDesde < this.#esperaMs) {
        const error = new Error(`Circuito ${this.#nombre} abierto: se omite la llamada`);
        error.circuitoAbierto = true;
        throw error;
      }
      this.#estado = CircuitBreaker.SEMIABIERTO;
    }

    try {
      const resultado = await operacion();
      this.#registrarExito();
      return resultado;
    } catch (error) {
      this.#registrarFallo();
      throw error;
    }
  }

  #registrarExito() {
    if (this.#estado !== CircuitBreaker.CERRADO) {
      console.info(`[circuito:${this.#nombre}] Recuperado -> CERRADO`);
    }
    this.#estado = CircuitBreaker.CERRADO;
    this.#fallosSeguidos = 0;
  }

  #registrarFallo() {
    this.#fallosSeguidos += 1;
    if (this.#estado === CircuitBreaker.SEMIABIERTO || this.#fallosSeguidos >= this.#umbralFallos) {
      this.#estado = CircuitBreaker.ABIERTO;
      this.#abiertoDesde = Date.now();
      console.warn(`[circuito:${this.#nombre}] ${this.#fallosSeguidos} fallo(s) -> ABIERTO por ${this.#esperaMs / 1000} s`);
    }
  }
}

module.exports = CircuitBreaker;
