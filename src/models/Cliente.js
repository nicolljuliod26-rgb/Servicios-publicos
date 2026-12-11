const AppError = require('../errors/AppError');
const { validarTexto } = require('../utils/validaciones');

/**
 * Cliente de la empresa de servicios públicos.
 * Campos privados (#) y setters que validan: no puede existir un Cliente con datos inválidos.
 * El estado (1 activo / 0 eliminado) NO tiene setter público: solo cambia con desactivar().
 */
class Cliente {
  #id;
  #cuentaId;
  #documento;
  #nombre;
  #direccion;
  #ciudad;
  #telefono = null;
  #estado;
  #creadoEn;
  #servicios = null;

  constructor({ id = null, cuentaId, documento, nombre, direccion, ciudad, telefono = null, estado = 1, creadoEn = null }) {
    this.#id = id;
    this.#cuentaId = cuentaId;
    this.documento = documento;
    this.nombre = nombre;
    this.direccion = direccion;
    this.ciudad = ciudad;
    this.telefono = telefono;
    this.#estado = estado;
    this.#creadoEn = creadoEn;
  }

  static desdeFila(fila) {
    return new Cliente({
      id: fila.id,
      cuentaId: fila.cuenta_id,
      documento: fila.documento,
      nombre: fila.nombre,
      direccion: fila.direccion,
      ciudad: fila.ciudad,
      telefono: fila.telefono,
      estado: fila.estado,
      creadoEn: fila.creado_en,
    });
  }

  get id() { return this.#id; }
  get cuentaId() { return this.#cuentaId; }
  get documento() { return this.#documento; }
  get nombre() { return this.#nombre; }
  get direccion() { return this.#direccion; }
  get ciudad() { return this.#ciudad; }
  get telefono() { return this.#telefono; }
  get estado() { return this.#estado; }
  get activo() { return this.#estado === 1; }

  set documento(valor) {
    const limpio = validarTexto(typeof valor === 'number' ? String(valor) : valor, 'documento', { min: 5, max: 20 });
    if (!/^[0-9A-Za-z-]+$/.test(limpio)) {
      throw AppError.solicitudInvalida('El documento solo admite números, letras y guiones', 'documento');
    }
    this.#documento = limpio;
  }

  set nombre(valor) {
    this.#nombre = validarTexto(valor, 'nombre', { min: 3, max: 120 });
  }

  set direccion(valor) {
    this.#direccion = validarTexto(valor, 'direccion', { min: 5, max: 200 });
  }

  set ciudad(valor) {
    const limpio = validarTexto(valor, 'ciudad', { min: 2, max: 80 });
    if (!/^[\p{L} .'-]+$/u.test(limpio)) {
      throw AppError.solicitudInvalida('La ciudad solo admite letras y espacios', 'ciudad');
    }
    this.#ciudad = limpio;
  }

  set telefono(valor) {
    const limpio = validarTexto(typeof valor === 'number' ? String(valor) : valor, 'telefono', { requerido: false, max: 20 });
    if (limpio !== null && !/^[0-9+() -]{7,20}$/.test(limpio)) {
      throw AppError.solicitudInvalida('El teléfono debe tener entre 7 y 20 dígitos', 'telefono');
    }
    this.#telefono = limpio;
  }

  /** Lista de servicios contratados (solo para el detalle del cliente). */
  set servicios(lista) {
    this.#servicios = Array.isArray(lista) ? lista : null;
  }

  /** Aplica solo los campos editables que vengan en la petición (id, estado y cuenta se ignoran). */
  actualizarCon(datos) {
    for (const campo of ['documento', 'nombre', 'direccion', 'ciudad', 'telefono']) {
      if (Object.hasOwn(datos, campo)) this[campo] = datos[campo];
    }
  }

  /** Borrado lógico. */
  desactivar() {
    this.#estado = 0;
  }

  toJSON() {
    const json = {
      id: this.#id,
      documento: this.#documento,
      nombre: this.#nombre,
      direccion: this.#direccion,
      ciudad: this.#ciudad,
      telefono: this.#telefono,
      estado: this.#estado,
      cuentaId: this.#cuentaId,
      creadoEn: this.#creadoEn,
    };
    if (this.#servicios) json.servicios = this.#servicios;
    return json;
  }
}

module.exports = Cliente;
