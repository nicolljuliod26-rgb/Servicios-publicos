const config = require('../config/env');

/** Error de la API de IA. `reintentable` = vale la pena intentar de nuevo (429, 5xx, red). */
class ErrorIA extends Error {
  constructor(mensaje, { status = null, reintentable = false } = {}) {
    super(mensaje);
    this.name = 'ErrorIA';
    this.status = status;
    this.reintentable = reintentable;
  }
}

/**
 * PATRÓN ADAPTER
 * Problema: Groq usa el formato de "chat completions" de OpenAI
 * (messages[], choices[0].message.content, usage...). El resto del servicio solo
 * quiere "dame un texto a partir de estas instrucciones".
 * Solución: este adaptador expone generar({ sistema, usuario }) y devuelve un
 * objeto propio: { texto, modelo, proveedor }. Cambiar a Gemini u OpenAI sería
 * escribir otro adaptador con el mismo método.
 */
class GroqAdapter {
  #url;
  #llave;
  #modelo;
  #timeoutMs;

  constructor({ url = config.ia.url, llave = config.ia.llave, modelo = config.ia.modelo, timeoutMs = config.ia.timeoutMs } = {}) {
    this.#url = url;
    this.#llave = llave;
    this.#modelo = modelo;
    this.#timeoutMs = timeoutMs;
  }

  get configurado() {
    return this.#llave.length > 0;
  }

  async generar({ sistema, usuario, maxTokens = 450, temperatura = 0.4 }) {
    if (!this.configurado) {
      throw new ErrorIA('No hay llave de IA configurada (IA_API_KEY)');
    }

    let respuesta;
    try {
      respuesta = await fetch(`${this.#url}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.#llave}`, // la llave nunca sale en respuestas ni en logs
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.#modelo,
          temperature: temperatura,
          max_tokens: maxTokens,
          messages: [
            { role: 'system', content: sistema },
            { role: 'user', content: usuario },
          ],
        }),
        signal: AbortSignal.timeout(this.#timeoutMs),
      });
    } catch (error) {
      const causa = error.name === 'TimeoutError' ? 'tiempo de espera agotado' : error.message;
      throw new ErrorIA(`Groq no respondió: ${causa}`, { reintentable: true });
    }

    const datos = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) {
      const motivo = datos?.error?.message || 'sin detalle';
      const cuotaAgotada = respuesta.status === 429;
      throw new ErrorIA(
        cuotaAgotada ? `Cuota de Groq agotada: ${motivo}` : `Groq respondió ${respuesta.status}: ${motivo}`,
        { status: respuesta.status, reintentable: cuotaAgotada || respuesta.status >= 500 }
      );
    }
    return this.#adaptar(datos);
  }

  #adaptar(datos) {
    const texto = datos?.choices?.[0]?.message?.content;
    if (typeof texto !== 'string' || texto.trim() === '') {
      throw new ErrorIA('Groq devolvió una respuesta vacía');
    }
    return { texto: texto.trim(), modelo: datos.model || this.#modelo, proveedor: 'Groq' };
  }
}

module.exports = { GroqAdapter, ErrorIA };
