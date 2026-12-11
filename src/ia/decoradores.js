/**
 * PATRÓN DECORATOR
 * Problema: queremos reintentos ante cuota agotada/errores temporales y medir
 * cuánto tarda cada llamada a la IA, sin llenar el adaptador de Groq con esa lógica.
 * Solución: decoradores que envuelven a cualquier objeto con el método generar()
 * y le agregan un comportamiento. Se pueden apilar:
 *
 *   new ConRegistroTiempo(new ConReintentos(new GroqAdapter()))
 */
class GeneradorTextoDecorator {
  #envuelto;

  constructor(envuelto) {
    this.#envuelto = envuelto;
  }

  get configurado() {
    return this.#envuelto.configurado;
  }

  generar(peticion) {
    return this.#envuelto.generar(peticion);
  }
}

/** Reintenta solo los errores marcados como reintentables, con espera creciente. */
class ConReintentos extends GeneradorTextoDecorator {
  #reintentos;
  #esperaMs;

  constructor(envuelto, { reintentos = 1, esperaMs = 1500 } = {}) {
    super(envuelto);
    this.#reintentos = reintentos;
    this.#esperaMs = esperaMs;
  }

  async generar(peticion) {
    for (let intento = 0; ; intento += 1) {
      try {
        return await super.generar(peticion);
      } catch (error) {
        if (!error.reintentable || intento >= this.#reintentos) throw error;
        const espera = this.#esperaMs * (intento + 1);
        console.warn(`[ia] Intento ${intento + 1} falló (${error.message}). Reintento en ${espera} ms`);
        await new Promise((resolver) => setTimeout(resolver, espera));
      }
    }
  }
}

/** Registra en el log la duración de cada llamada y si terminó bien o mal. */
class ConRegistroTiempo extends GeneradorTextoDecorator {
  async generar(peticion) {
    const inicio = performance.now();
    try {
      const resultado = await super.generar(peticion);
      console.info(`[ia] Texto generado con ${resultado.modelo} en ${Math.round(performance.now() - inicio)} ms`);
      return resultado;
    } catch (error) {
      console.warn(`[ia] Falló después de ${Math.round(performance.now() - inicio)} ms: ${error.message}`);
      throw error;
    }
  }
}

module.exports = { GeneradorTextoDecorator, ConReintentos, ConRegistroTiempo };
