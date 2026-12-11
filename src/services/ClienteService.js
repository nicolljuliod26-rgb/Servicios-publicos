const AppError = require('../errors/AppError');
const Cliente = require('../models/Cliente');
const ClienteRepository = require('../repositories/ClienteRepository');
const ServicioRepository = require('../repositories/ServicioRepository');
const { validarId } = require('../utils/validaciones');

class ClienteService {
  #clientes;
  #servicios;

  constructor({ clientes = new ClienteRepository(), servicios = new ServicioRepository() } = {}) {
    this.#clientes = clientes;
    this.#servicios = servicios;
  }

  listar() {
    return this.#clientes.listarActivos();
  }

  /** Cliente activo con sus servicios contratados. */
  async obtener(idRecibido) {
    const cliente = await this.obtenerActivo(idRecibido);
    cliente.servicios = await this.#servicios.listarPorCliente(cliente.id);
    return cliente;
  }

  async obtenerActivo(idRecibido) {
    const id = validarId(idRecibido, 'id');
    const cliente = await this.#clientes.buscarPorId(id);
    if (!cliente || !cliente.activo) throw AppError.noEncontrado('El cliente no existe');
    return cliente;
  }

  async crear(datos, cuentaId) {
    // Solo se toman los campos permitidos; estado y cuenta los pone el servidor.
    const cliente = new Cliente({
      cuentaId,
      documento: datos.documento,
      nombre: datos.nombre,
      direccion: datos.direccion,
      ciudad: datos.ciudad,
      telefono: datos.telefono ?? null,
    });
    await this.#verificarDocumentoLibre(cliente.documento);
    return this.#clientes.crear(cliente);
  }

  async actualizar(idRecibido, datos) {
    const cliente = await this.obtenerActivo(idRecibido);
    const documentoAnterior = cliente.documento;
    cliente.actualizarCon(datos);
    if (cliente.documento !== documentoAnterior) {
      await this.#verificarDocumentoLibre(cliente.documento);
    }
    return this.#clientes.actualizar(cliente);
  }

  /** Borrado lógico (estado = 0). */
  async eliminar(idRecibido) {
    const cliente = await this.obtenerActivo(idRecibido);
    await this.#clientes.eliminar(cliente.id);
  }

  async #verificarDocumentoLibre(documento) {
    if (await this.#clientes.buscarPorDocumento(documento)) {
      throw AppError.conflicto(`Ya existe un cliente con el documento ${documento}`);
    }
  }
}

module.exports = ClienteService;
