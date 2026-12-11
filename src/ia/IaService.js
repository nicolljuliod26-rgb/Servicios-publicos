const config = require('../config/env');
const { GroqAdapter } = require('./GroqAdapter');
const { ConReintentos, ConRegistroTiempo } = require('./decoradores');
const { promptConsumos, promptBorradorPqrs } = require('./prompts');

const TEXTO_FIJO_CONSUMOS = 'El análisis automático no está disponible en este momento (el servicio de IA no respondió o se agotó su cuota). '
  + 'Revise la tabla de consumos y el dato de clima de cada periodo para identificar la tendencia.';
const TEXTO_FIJO_PQRS = 'No se pudo generar un borrador automático para esta PQRS (el servicio de IA no respondió o se agotó su cuota). '
  + 'El funcionario debe redactar la respuesta manualmente.';

/** Quita restos de markdown que el modelo a veces agrega y limita la longitud. */
function limpiarTexto(texto, maximo = 1600) {
  return texto
    .replace(/\*\*|__|`/g, '')
    .replace(/^#+\s*/gm, '')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maximo);
}

/**
 * Pide textos a la IA y NUNCA lanza errores: si la IA falla, devuelve un texto fijo
 * con generadoPorIA = false. Así el PDF se genera siempre.
 * Resultado: { texto, generadoPorIA, modelo }
 */
class IaService {
  #generador;

  constructor({
    generador = new ConRegistroTiempo(new ConReintentos(new GroqAdapter(), { reintentos: config.ia.reintentos })),
  } = {}) {
    this.#generador = generador;
  }

  get configurado() {
    return this.#generador.configurado;
  }

  async explicarConsumos(cliente, servicios) {
    return this.#pedir(promptConsumos(cliente, servicios), TEXTO_FIJO_CONSUMOS, 450);
  }

  async redactarBorradorPqrs(pqrs) {
    return this.#pedir(promptBorradorPqrs(pqrs), TEXTO_FIJO_PQRS, 350);
  }

  textoFijoPqrs(motivo = null) {
    return { texto: motivo || TEXTO_FIJO_PQRS, generadoPorIA: false, modelo: null };
  }

  async #pedir(prompt, textoFijo, maxTokens) {
    try {
      const { texto, modelo } = await this.#generador.generar({ ...prompt, maxTokens });
      return { texto: limpiarTexto(texto), generadoPorIA: true, modelo };
    } catch (error) {
      console.warn(`[ia] Se usa el texto fijo: ${error.message}`);
      return { texto: textoFijo, generadoPorIA: false, modelo: null };
    }
  }
}

module.exports = IaService;
