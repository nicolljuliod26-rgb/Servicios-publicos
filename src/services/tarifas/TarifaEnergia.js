const TarifaStrategy = require('./TarifaStrategy');

/** Energía: sin cargo fijo; nivel de subsistencia (hasta 130 kWh) y excedente. */
class TarifaEnergia extends TarifaStrategy {
  static LIMITE_SUBSISTENCIA = 130;
  static VALOR_SUBSISTENCIA = 720;
  static VALOR_EXCEDENTE = 905;

  calcular(cantidad) {
    const { LIMITE_SUBSISTENCIA, VALOR_SUBSISTENCIA, VALOR_EXCEDENTE } = TarifaEnergia;
    const subsistencia = Math.min(cantidad, LIMITE_SUBSISTENCIA);
    const excedente = Math.max(cantidad - LIMITE_SUBSISTENCIA, 0);
    return this.armarResultado({
      unidad: 'kWh',
      cargoFijo: 0,
      valorConsumo: subsistencia * VALOR_SUBSISTENCIA + excedente * VALOR_EXCEDENTE,
      detalle: 'Subsistencia hasta 130 kWh a $720/kWh + excedente a $905/kWh',
    });
  }
}

module.exports = TarifaEnergia;
