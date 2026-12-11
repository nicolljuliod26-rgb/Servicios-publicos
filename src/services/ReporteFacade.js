const config = require('../config/env');
const ServiciosApiCliente = require('../clients/ServiciosApiCliente');
const IaService = require('../ia/IaService');
const ReporteFactory = require('../reportes/ReporteFactory');
const ReporteFactura = require('../reportes/ReporteFactura');
const { validarId, fechaArchivo } = require('../utils/formato');

/**
 * PATRÓN FACADE
 * Problema: generar un reporte implica varios subsistemas: pedir datos a otro
 * microservicio por HTTP, ordenar esos datos, consultar la IA, elegir el
 * generador de PDF y dibujarlo. El controlador no debería coordinar todo eso.
 * Solución: una fachada con un método simple por reporte. El controlador
 * solo llama, por ejemplo, generarReporteFactura(id, sesion).
 *
 * Orden importante: PRIMERO se obtienen todos los datos (si srv-servicios falla,
 * se responde 502/503 en JSON) y DESPUÉS se dibuja el PDF completo en memoria.
 */
class ReporteFacade {
  #api;
  #ia;

  constructor({ api = new ServiciosApiCliente(), ia = new IaService() } = {}) {
    this.#api = api;
    this.#ia = ia;
  }

  async generarReporteFactura(facturaIdRecibido, sesion) {
    const facturaId = validarId(facturaIdRecibido, 'facturaId');
    const factura = await this.#api.obtenerFactura(facturaId, sesion.token);

    const buffer = await ReporteFactory.crear('factura').generar(factura, this.#contexto(sesion));
    return { buffer, nombreArchivo: `factura_${ReporteFactura.numeroFactura(factura.id)}_${factura.periodo}.pdf` };
  }

  async generarReporteConsumos(clienteIdRecibido, sesion) {
    const clienteId = validarId(clienteIdRecibido, 'clienteId');
    const cliente = await this.#api.obtenerCliente(clienteId, sesion.token);

    // Consumos de cada servicio del cliente, en paralelo.
    const servicios = await Promise.all(
      (cliente.servicios || []).map(async (servicio) => ({
        ...servicio,
        consumos: await this.#api.obtenerConsumosDeServicio(servicio.id, sesion.token),
      }))
    );

    const conDatos = servicios.filter((s) => s.consumos.length > 0);
    const analisis = conDatos.length > 0
      ? await this.#ia.explicarConsumos(cliente, conDatos)
      : { texto: 'Sin registros de consumo para analizar.', generadoPorIA: false, modelo: null };

    const buffer = await ReporteFactory.crear('consumos').generar({ cliente, servicios, analisis }, this.#contexto(sesion));
    return { buffer, nombreArchivo: `historial_consumos_cliente_${cliente.id}_${fechaArchivo()}.pdf` };
  }

  async generarReportePqrs(sesion) {
    const pqrs = await this.#api.listarPqrs(sesion.token);
    const borradores = await this.#generarBorradores(pqrs.filter((p) => p.estado === 'abierta'));

    const buffer = await ReporteFactory.crear('pqrs').generar({ pqrs, borradores }, this.#contexto(sesion));
    return { buffer, nombreArchivo: `reporte_pqrs_${fechaArchivo()}.pdf` };
  }

  /**
   * Un borrador por PQRS abierta (las más antiguas primero, que son las más urgentes).
   * Si la IA falla una vez, no se insiste con las demás en este reporte.
   */
  async #generarBorradores(abiertas) {
    const borradores = new Map();
    const ordenadas = [...abiertas].sort((a, b) => new Date(a.fechaCreacion) - new Date(b.fechaCreacion));
    let iaDisponible = true;

    for (const [indice, p] of ordenadas.entries()) {
      if (indice >= config.ia.maxPqrs) {
        borradores.set(p.id, this.#ia.textoFijoPqrs(
          `Se generan borradores automáticos para las ${config.ia.maxPqrs} PQRS abiertas más antiguas. Esta debe redactarse manualmente.`
        ));
      } else if (!iaDisponible) {
        borradores.set(p.id, this.#ia.textoFijoPqrs());
      } else {
        const borrador = await this.#ia.redactarBorradorPqrs(p);
        iaDisponible = borrador.generadoPorIA;
        borradores.set(p.id, borrador);
      }
    }
    return borradores;
  }

  #contexto(sesion) {
    return { correo: sesion.correo, fechaGeneracion: new Date() };
  }
}

module.exports = ReporteFacade;
