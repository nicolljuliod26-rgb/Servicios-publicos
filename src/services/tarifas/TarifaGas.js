const TarifaStrategy = require('./TarifaStrategy');

/** Gas natural: cargo fijo + tarifa plana por m³. */
class TarifaGas extends TarifaStrategy {
  static CARGO_FIJO = 4300;
  static VALOR_M3 = 2650;

  calcular(cantidad) {
    return this.armarResultado({
      unidad: 'm³',
      cargoFijo: TarifaGas.CARGO_FIJO,
      valorConsumo: cantidad * TarifaGas.VALOR_M3,
      detalle: 'Cargo fijo $4.300 + $2.650/m³',
    });
  }
}

module.exports = TarifaGas;
