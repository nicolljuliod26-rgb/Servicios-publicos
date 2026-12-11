const AppError = require('../errors/AppError');
const Factura = require('../models/Factura');
const FacturaRepository = require('../repositories/FacturaRepository');
const ConsumoRepository = require('../repositories/ConsumoRepository');
const ServicioRepository = require('../repositories/ServicioRepository');
const ClienteRepository = require('../repositories/ClienteRepository');
const CalculadoraTarifa = require('./tarifas/CalculadoraTarifa');
const { validarId, hoyColombia, sumarDias } = require('../utils/validaciones');

const DIAS_PARA_PAGAR = 15;

class FacturaService {
  #facturas;
  #consumos;
  #servicios;
  #clientes;
  #calculadora;

  constructor({
    facturas = new FacturaRepository(),
    consumos = new ConsumoRepository(),
    servicios = new ServicioRepository(),
    clientes = new ClienteRepository(),
    calculadora = new CalculadoraTarifa(),
  } = {}) {
    this.#facturas = facturas;
    this.#consumos = consumos;
    this.#servicios = servicios;
    this.#clientes = clientes;
    this.#calculadora = calculadora;
  }

  async listarPorCliente(clienteIdRecibido) {
    const clienteId = validarId(clienteIdRecibido, 'clienteId');
    if (!(await this.#clientes.buscarPorId(clienteId))) {
      throw AppError.noEncontrado('El cliente no existe');
    }
    return this.#facturas.listarPorCliente(clienteId);
  }

  async obtener(idRecibido) {
    const id = validarId(idRecibido, 'id');
    const factura = await this.#facturas.buscarPorId(id);
    if (!factura) throw AppError.noEncontrado('La factura no existe');
    return factura;
  }

  /**
   * Genera la factura de un consumo. El cliente solo envía consumoId:
   * cantidad, tarifa y valor se toman de la base de datos y se calculan aquí.
   */
  async crear(datos) {
    const consumoId = validarId(datos?.consumoId, 'consumoId');
    const consumo = await this.#consumos.buscarPorId(consumoId);
    if (!consumo) throw AppError.solicitudInvalida('El consumo indicado no existe', 'consumoId');
    if (consumo.facturado || (await this.#facturas.existeParaConsumo(consumoId))) {
      throw AppError.conflicto('Ese consumo ya tiene factura');
    }

    const servicio = await this.#servicios.buscarPorId(consumo.servicioId);
    const calculo = this.#calculadora.calcular(servicio.tipo, consumo.cantidad);

    const factura = new Factura({
      consumoId: consumo.id,
      clienteId: servicio.clienteId,
      servicioId: servicio.id,
      periodo: consumo.periodo,
      cantidad: consumo.cantidad,
      unidad: calculo.unidad,
      cargoFijo: calculo.cargoFijo,
      valorConsumo: calculo.valorConsumo,
      valorTotal: calculo.valorTotal,
      detalleTarifa: calculo.detalle,
      fechaVencimiento: sumarDias(hoyColombia(), DIAS_PARA_PAGAR),
    });
    return this.#facturas.crear(factura);
  }

  async pagar(idRecibido) {
    const factura = await this.obtener(idRecibido);
    factura.marcarPagada(); // lanza 409 si ya estaba pagada
    const actualizada = await this.#facturas.actualizar(factura);
    if (!actualizada) throw AppError.conflicto('La factura ya está pagada');
    return actualizada;
  }
}

module.exports = FacturaService;
