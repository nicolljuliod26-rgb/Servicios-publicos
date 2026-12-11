const AppError = require('../errors/AppError');
const { TIPOS_PQRS, validarId, validarTexto, validarEnLista } = require('../utils/validaciones');

/**
 * Petición, Queja, Reclamo o Sugerencia.
 * Nace 'abierta' y pasa a 'respondida' solo con responder(). El estado no tiene setter.
 */
class Pqrs {
  #id;
  #clienteId;
  #tipo;
  #asunto;
  #descripcion;
  #estado;
  #respuesta;
  #respondidaPor;
  #cuentaId;
  #fechaCreacion;
  #fechaRespuesta;
  #clienteNombre;

  constructor({
    id = null, clienteId, tipo, asunto, descripcion, estado = 'abierta', respuesta = null,
    respondidaPor = null, cuentaId, fechaCreacion = null, fechaRespuesta = null, clienteNombre = null,
  }) {
    this.#id = id;
    this.clienteId = clienteId;
    this.tipo = tipo;
    this.asunto = asunto;
    this.descripcion = descripcion;
    this.#estado = estado;
    this.#respuesta = respuesta;
    this.#respondidaPor = respondidaPor;
    this.#cuentaId = cuentaId;
    this.#fechaCreacion = fechaCreacion;
    this.#fechaRespuesta = fechaRespuesta;
    this.#clienteNombre = clienteNombre;
  }

  static desdeFila(fila) {
    return new Pqrs({
      id: fila.id,
      clienteId: fila.cliente_id,
      tipo: fila.tipo,
      asunto: fila.asunto,
      descripcion: fila.descripcion,
      estado: fila.estado,
      respuesta: fila.respuesta,
      respondidaPor: fila.respondida_por,
      cuentaId: fila.cuenta_id,
      fechaCreacion: fila.fecha_creacion,
      fechaRespuesta: fila.fecha_respuesta,
      clienteNombre: fila.cliente_nombre ?? null,
    });
  }

  get id() { return this.#id; }
  get clienteId() { return this.#clienteId; }
  get tipo() { return this.#tipo; }
  get asunto() { return this.#asunto; }
  get descripcion() { return this.#descripcion; }
  get estado() { return this.#estado; }
  get respuesta() { return this.#respuesta; }
  get respondidaPor() { return this.#respondidaPor; }
  get cuentaId() { return this.#cuentaId; }
  get fechaRespuesta() { return this.#fechaRespuesta; }
  get abierta() { return this.#estado === 'abierta'; }

  set clienteId(valor) { this.#clienteId = validarId(valor, 'clienteId'); }
  set tipo(valor) { this.#tipo = validarEnLista(valor, 'tipo', TIPOS_PQRS); }
  set asunto(valor) { this.#asunto = validarTexto(valor, 'asunto', { min: 5, max: 150 }); }
  set descripcion(valor) {
    this.#descripcion = validarTexto(valor, 'descripcion', { min: 10, max: 1000, conservarSaltos: true });
  }

  /** Solo una PQRS abierta se puede editar. El cliente al que pertenece no cambia. */
  actualizarCon(datos) {
    if (!this.abierta) throw AppError.conflicto('Una PQRS respondida ya no se puede editar');
    for (const campo of ['tipo', 'asunto', 'descripcion']) {
      if (Object.hasOwn(datos, campo)) this[campo] = datos[campo];
    }
  }

  /** Registrar la respuesta es lo único que cambia el estado a 'respondida'. */
  responder(texto, correoFuncionario) {
    if (!this.abierta) throw AppError.conflicto('La PQRS ya fue respondida');
    this.#respuesta = validarTexto(texto, 'respuesta', { min: 10, max: 2000, conservarSaltos: true });
    this.#respondidaPor = String(correoFuncionario).slice(0, 150);
    this.#estado = 'respondida';
    this.#fechaRespuesta = new Date();
  }

  toJSON() {
    return {
      id: this.#id,
      clienteId: this.#clienteId,
      ...(this.#clienteNombre ? { clienteNombre: this.#clienteNombre } : {}),
      tipo: this.#tipo,
      asunto: this.#asunto,
      descripcion: this.#descripcion,
      estado: this.#estado,
      respuesta: this.#respuesta,
      respondidaPor: this.#respondidaPor,
      fechaCreacion: this.#fechaCreacion,
      fechaRespuesta: this.#fechaRespuesta,
    };
  }
}

module.exports = Pqrs;
