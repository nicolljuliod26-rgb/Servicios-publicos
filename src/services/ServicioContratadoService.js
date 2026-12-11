const AppError = require('../errors/AppError');
const ServicioContratado = require('../models/ServicioContratado');
const ServicioRepository = require('../repositories/ServicioRepository');
const ClienteRepository = require('../repositories/ClienteRepository');
const { validarId } = require('../utils/validaciones');

class ServicioContratadoService {
  #servicios;
  #clientes;

  constructor({ servicios = new ServicioRepository(), clientes = new ClienteRepository() } = {}) {
    this.#servicios = servicios;
    this.#clientes = clientes;
  }

  listar() {
    return this.#servicios.listar();
  }

  async listarPorCliente(clienteIdRecibido) {
    const clienteId = validarId(clienteIdRecibido, 'clienteId');
    const cliente = await this.#clientes.buscarPorId(clienteId);
    if (!cliente || !cliente.activo) throw AppError.noEncontrado('El cliente no existe');
    return this.#servicios.listarPorCliente(clienteId);
  }

  async obtener(idRecibido) {
    const id = validarId(idRecibido, 'id');
    const servicio = await this.#servicios.buscarPorId(id);
    if (!servicio) throw AppError.noEncontrado('El servicio contratado no existe');
    return servicio;
  }

  async crear(datos) {
    const servicio = new ServicioContratado({
      clienteId: datos.clienteId,
      tipo: datos.tipo,
      numeroMedidor: datos.numeroMedidor,
      fechaInicio: datos.fechaInicio ?? null,
    });

    const cliente = await this.#clientes.buscarPorId(servicio.clienteId);
    if (!cliente || !cliente.activo) {
      throw AppError.solicitudInvalida('El cliente indicado no existe', 'clienteId');
    }
    await this.#verificarNoDuplicado(servicio);
    return this.#servicios.crear(servicio);
  }

  async actualizar(idRecibido, datos) {
    const servicio = await this.obtener(idRecibido);
    servicio.actualizarCon(datos);
    if (servicio.activo) await this.#verificarNoDuplicado(servicio);
    return this.#servicios.actualizar(servicio);
  }

  async eliminar(idRecibido) {
    const servicio = await this.obtener(idRecibido);
    if (await this.#servicios.tieneConsumosOFacturas(servicio.id)) {
      throw AppError.conflicto('No se puede eliminar: el servicio tiene consumos o facturas. Puede desactivarlo (estado 0).');
    }
    await this.#servicios.eliminar(servicio.id);
  }

  /** Regla: un cliente no puede tener dos servicios activos del mismo tipo (409). */
  async #verificarNoDuplicado(servicio) {
    const existe = await this.#servicios.existeActivoDelTipo(servicio.clienteId, servicio.tipo, servicio.id ?? 0);
    if (existe) {
      throw AppError.conflicto(`El cliente ya tiene un servicio de ${servicio.tipo} activo`);
    }
  }
}

module.exports = ServicioContratadoService;
