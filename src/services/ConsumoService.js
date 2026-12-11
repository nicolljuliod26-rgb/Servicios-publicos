const AppError = require('../errors/AppError');
const Consumo = require('../models/Consumo');
const ConsumoRepository = require('../repositories/ConsumoRepository');
const ServicioRepository = require('../repositories/ServicioRepository');
const ClienteRepository = require('../repositories/ClienteRepository');
const ClimaService = require('./clima/ClimaService');
const { validarId } = require('../utils/validaciones');

class ConsumoService {
  #consumos;
  #servicios;
  #clientes;
  #clima;

  constructor({
    consumos = new ConsumoRepository(),
    servicios = new ServicioRepository(),
    clientes = new ClienteRepository(),
    clima = new ClimaService(),
  } = {}) {
    this.#consumos = consumos;
    this.#servicios = servicios;
    this.#clientes = clientes;
    this.#clima = clima;
  }

  async listarPorServicio(servicioIdRecibido) {
    const servicioId = validarId(servicioIdRecibido, 'servicioId');
    if (!(await this.#servicios.buscarPorId(servicioId))) {
      throw AppError.noEncontrado('El servicio contratado no existe');
    }
    return this.#consumos.listarPorServicio(servicioId);
  }

  /**
   * Registra una lectura. Antes de guardar consulta Open-Meteo con la ciudad del
   * cliente; si la API no responde, el consumo se guarda igual con el clima en null.
   */
  async registrar(datos) {
    const consumo = new Consumo({
      servicioId: datos.servicioId,
      cantidad: datos.cantidad,
      fechaLectura: datos.fechaLectura,
    });

    const servicio = await this.#servicios.buscarPorId(consumo.servicioId);
    if (!servicio) throw AppError.solicitudInvalida('El servicio indicado no existe', 'servicioId');
    if (!servicio.activo) throw AppError.solicitudInvalida('El servicio está inactivo', 'servicioId');

    const cliente = await this.#clientes.buscarPorId(servicio.clienteId);
    if (!cliente || !cliente.activo) throw AppError.solicitudInvalida('El cliente del servicio no está activo', 'servicioId');

    if (await this.#consumos.existePeriodo(consumo.servicioId, consumo.periodo)) {
      throw AppError.conflicto(`Ya hay una lectura de ${servicio.tipo} para el periodo ${consumo.periodo}`);
    }

    const datoClima = await this.#clima.obtenerResumen(cliente.ciudad, consumo.fechaLectura);
    consumo.asignarClima(datoClima);

    const guardado = await this.#consumos.crear(consumo);
    return { consumo: guardado, datoClima, climaConsultado: true };
  }

  async actualizar(idRecibido, datos) {
    const consumo = await this.#obtener(idRecibido);
    if (consumo.facturado) throw AppError.conflicto('El consumo ya fue facturado y no se puede modificar');

    const fechaAnterior = consumo.fechaLectura;
    consumo.actualizarCon(datos);

    let datoClima = null;
    const climaConsultado = consumo.fechaLectura !== fechaAnterior;
    if (climaConsultado) {
      if (await this.#consumos.existePeriodo(consumo.servicioId, consumo.periodo, consumo.id)) {
        throw AppError.conflicto(`Ya hay una lectura para el periodo ${consumo.periodo}`);
      }
      // Cambió el periodo: se vuelve a consultar el clima.
      const servicio = await this.#servicios.buscarPorId(consumo.servicioId);
      const cliente = await this.#clientes.buscarPorId(servicio.clienteId);
      datoClima = await this.#clima.obtenerResumen(cliente.ciudad, consumo.fechaLectura);
      consumo.asignarClima(datoClima);
    }
    const guardado = await this.#consumos.actualizar(consumo);
    return { consumo: guardado, datoClima, climaConsultado };
  }

  async eliminar(idRecibido) {
    const consumo = await this.#obtener(idRecibido);
    if (consumo.facturado) throw AppError.conflicto('El consumo tiene una factura asociada y no se puede eliminar');
    await this.#consumos.eliminar(consumo.id);
  }

  async #obtener(idRecibido) {
    const id = validarId(idRecibido, 'id');
    const consumo = await this.#consumos.buscarPorId(id);
    if (!consumo) throw AppError.noEncontrado('El consumo no existe');
    return consumo;
  }
}

module.exports = ConsumoService;
