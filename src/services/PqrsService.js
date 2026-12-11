const AppError = require('../errors/AppError');
const Pqrs = require('../models/Pqrs');
const PqrsRepository = require('../repositories/PqrsRepository');
const ClienteRepository = require('../repositories/ClienteRepository');
const { validarId, validarEnLista } = require('../utils/validaciones');

class PqrsService {
  #pqrs;
  #clientes;

  constructor({ pqrs = new PqrsRepository(), clientes = new ClienteRepository() } = {}) {
    this.#pqrs = pqrs;
    this.#clientes = clientes;
  }

  listar(estadoRecibido) {
    const estado = estadoRecibido ? validarEnLista(estadoRecibido, 'estado', ['abierta', 'respondida']) : null;
    return this.#pqrs.listar(estado);
  }

  async obtener(idRecibido) {
    const id = validarId(idRecibido, 'id');
    const pqrs = await this.#pqrs.buscarPorId(id);
    if (!pqrs) throw AppError.noEncontrado('La PQRS no existe');
    return pqrs;
  }

  /** Siempre nace 'abierta', aunque el cliente envíe otro estado. */
  async crear(datos, cuentaId) {
    const pqrs = new Pqrs({
      clienteId: datos.clienteId,
      tipo: datos.tipo,
      asunto: datos.asunto,
      descripcion: datos.descripcion,
      cuentaId,
    });
    const cliente = await this.#clientes.buscarPorId(pqrs.clienteId);
    if (!cliente || !cliente.activo) {
      throw AppError.solicitudInvalida('El cliente indicado no existe', 'clienteId');
    }
    return this.#pqrs.crear(pqrs);
  }

  async actualizar(idRecibido, datos) {
    const pqrs = await this.obtener(idRecibido);
    pqrs.actualizarCon(datos); // 409 si ya fue respondida
    const actualizada = await this.#pqrs.actualizar(pqrs);
    if (!actualizada) throw AppError.conflicto('Una PQRS respondida ya no se puede editar');
    return actualizada;
  }

  /** Registrar la respuesta es lo único que pasa la PQRS a 'respondida'. */
  async responder(idRecibido, datos, correoFuncionario) {
    const pqrs = await this.obtener(idRecibido);
    pqrs.responder(datos?.respuesta, correoFuncionario);
    const respondida = await this.#pqrs.guardarRespuesta(pqrs);
    if (!respondida) throw AppError.conflicto('La PQRS ya fue respondida');
    return respondida;
  }

  async eliminar(idRecibido) {
    const pqrs = await this.obtener(idRecibido);
    if (!pqrs.abierta) throw AppError.conflicto('Una PQRS respondida se conserva como historial y no se elimina');
    await this.#pqrs.eliminar(pqrs.id);
  }
}

module.exports = PqrsService;
