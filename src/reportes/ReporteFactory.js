const AppError = require('../errors/AppError');
const ReporteFactura = require('./ReporteFactura');
const ReporteConsumos = require('./ReporteConsumos');
const ReportePqrs = require('./ReportePqrs');

/**
 * PATRÓN FACTORY METHOD
 * Problema: quien pide un reporte no debería saber qué clase concreta lo dibuja
 * ni cómo se construye.
 * Solución: la fábrica crea el generador correcto a partir del tipo pedido.
 * Agregar un cuarto reporte = crear su clase y registrarla aquí.
 */
class ReporteFactory {
  static #tipos = new Map([
    ['factura', ReporteFactura],
    ['consumos', ReporteConsumos],
    ['pqrs', ReportePqrs],
  ]);

  static crear(tipo) {
    const Clase = ReporteFactory.#tipos.get(tipo);
    if (!Clase) throw AppError.noEncontrado(`No existe el reporte "${tipo}"`);
    return new Clase();
  }
}

module.exports = ReporteFactory;
