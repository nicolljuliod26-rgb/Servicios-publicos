/**
 * PATRÓN STRATEGY — interfaz de la estrategia
 * Problema: cada servicio se cobra distinto (acueducto con consumo básico y
 * excedente, energía con nivel de subsistencia, gas con tarifa plana). Un gran
 * if/else por tipo en el service crecería con cada cambio de tarifa.
 * Solución: una clase por forma de cobro, todas con el mismo método calcular().
 *
 * Tarifas FICTICIAS para fines académicos (pesos colombianos).
 */
class TarifaStrategy {
  constructor() {
    if (new.target === TarifaStrategy) {
      throw new Error('TarifaStrategy es abstracta');
    }
  }

  /** @returns {{ unidad, cargoFijo, valorConsumo, valorTotal, detalle }} */
  calcular(cantidad) {
    throw new Error(`${this.constructor.name}.calcular no implementado (${cantidad})`);
  }

  /** Las facturas se liquidan en pesos enteros (sin centavos). */
  redondear(valor) {
    return Math.round(valor);
  }

  armarResultado({ unidad, cargoFijo, valorConsumo, detalle }) {
    const consumo = this.redondear(valorConsumo);
    return {
      unidad,
      cargoFijo,
      valorConsumo: consumo,
      valorTotal: this.redondear(cargoFijo + consumo),
      detalle,
    };
  }
}

module.exports = TarifaStrategy;
