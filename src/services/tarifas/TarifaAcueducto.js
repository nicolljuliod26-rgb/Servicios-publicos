const TarifaStrategy = require('./TarifaStrategy');

/** Acueducto: cargo fijo + consumo básico (hasta 13 m³) + excedente más caro. */
class TarifaAcueducto extends TarifaStrategy {
  static CARGO_FIJO = 9800;
  static LIMITE_BASICO = 13;
  static VALOR_BASICO = 3150;
  static VALOR_EXCEDENTE = 4250;

  calcular(cantidad) {
    const { CARGO_FIJO, LIMITE_BASICO, VALOR_BASICO, VALOR_EXCEDENTE } = TarifaAcueducto;
    const basico = Math.min(cantidad, LIMITE_BASICO);
    const excedente = Math.max(cantidad - LIMITE_BASICO, 0);
    return this.armarResultado({
      unidad: 'm³',
      cargoFijo: CARGO_FIJO,
      valorConsumo: basico * VALOR_BASICO + excedente * VALOR_EXCEDENTE,
      detalle: 'Cargo fijo $9.800 + básico hasta 13 m³ a $3.150/m³ + excedente a $4.250/m³',
    });
  }
}

module.exports = TarifaAcueducto;
