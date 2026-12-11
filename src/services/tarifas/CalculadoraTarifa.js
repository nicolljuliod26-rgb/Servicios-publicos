const TarifaAcueducto = require('./TarifaAcueducto');
const TarifaEnergia = require('./TarifaEnergia');
const TarifaGas = require('./TarifaGas');

/**
 * PATRÓN STRATEGY — contexto
 * Elige la estrategia según el tipo de servicio y le delega el cálculo.
 * Agregar un servicio nuevo = crear una estrategia y registrarla aquí.
 */
class CalculadoraTarifa {
  #estrategias;

  constructor() {
    this.#estrategias = new Map([
      ['Acueducto', new TarifaAcueducto()],
      ['Energía', new TarifaEnergia()],
      ['Gas', new TarifaGas()],
    ]);
  }

  calcular(tipoServicio, cantidad) {
    const estrategia = this.#estrategias.get(tipoServicio);
    if (!estrategia) {
      throw new Error(`No hay tarifa configurada para el servicio ${tipoServicio}`);
    }
    return estrategia.calcular(cantidad);
  }
}

module.exports = CalculadoraTarifa;
