const { TIPOS_SERVICIO, validarId, validarTexto, validarEnLista, validarFecha, validarEstadoBinario, hoyColombia } = require('../utils/validaciones');

const UNIDADES = Object.freeze({ Acueducto: 'm³', Energía: 'kWh', Gas: 'm³' });

/** Servicio que un cliente tiene contratado: Acueducto, Energía o Gas. */
class ServicioContratado {
  #id;
  #clienteId;
  #tipo;
  #numeroMedidor;
  #estado;
  #fechaInicio;
  #clienteNombre;

  constructor({ id = null, clienteId, tipo, numeroMedidor, estado = 1, fechaInicio = null, clienteNombre = null }) {
    this.#id = id;
    this.clienteId = clienteId;
    this.tipo = tipo;
    this.numeroMedidor = numeroMedidor;
    this.estado = estado;
    this.fechaInicio = fechaInicio ?? hoyColombia();
    this.#clienteNombre = clienteNombre;
  }

  static desdeFila(fila) {
    return new ServicioContratado({
      id: fila.id,
      clienteId: fila.cliente_id,
      tipo: fila.tipo,
      numeroMedidor: fila.numero_medidor,
      estado: fila.estado,
      fechaInicio: fila.fecha_inicio,
      clienteNombre: fila.cliente_nombre ?? null,
    });
  }

  get id() { return this.#id; }
  get clienteId() { return this.#clienteId; }
  get tipo() { return this.#tipo; }
  get numeroMedidor() { return this.#numeroMedidor; }
  get estado() { return this.#estado; }
  get activo() { return this.#estado === 1; }
  get fechaInicio() { return this.#fechaInicio; }
  get unidad() { return UNIDADES[this.#tipo]; }

  set clienteId(valor) { this.#clienteId = validarId(valor, 'clienteId'); }
  set tipo(valor) { this.#tipo = validarEnLista(valor, 'tipo', TIPOS_SERVICIO); }
  set numeroMedidor(valor) { this.#numeroMedidor = validarTexto(valor, 'numeroMedidor', { min: 3, max: 30 }); }
  set estado(valor) { this.#estado = validarEstadoBinario(valor, 'estado'); }
  set fechaInicio(valor) { this.#fechaInicio = validarFecha(valor, 'fechaInicio'); }

  actualizarCon(datos) {
    for (const campo of ['tipo', 'numeroMedidor', 'estado', 'fechaInicio']) {
      if (Object.hasOwn(datos, campo)) this[campo] = datos[campo];
    }
  }

  toJSON() {
    const json = {
      id: this.#id,
      clienteId: this.#clienteId,
      tipo: this.#tipo,
      unidad: this.unidad,
      numeroMedidor: this.#numeroMedidor,
      estado: this.#estado,
      fechaInicio: this.#fechaInicio,
    };
    if (this.#clienteNombre) json.clienteNombre = this.#clienteNombre;
    return json;
  }
}

module.exports = ServicioContratado;
