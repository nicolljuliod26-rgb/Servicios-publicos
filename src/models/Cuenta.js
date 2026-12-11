const { validarCorreo, validarTexto } = require('../utils/validaciones');

/**
 * Cuenta que inicia sesión con Google.
 * Campos privados (#) y acceso por getters/setters que validan (encapsulamiento).
 */
class Cuenta {
  #id = null;
  #correo;
  #nombre;
  #fotoUrl = null;
  #googleId = null;
  #creadoEn = null;
  #ultimoIngreso = null;

  constructor({ id = null, correo, nombre, fotoUrl = null, googleId = null, creadoEn = null, ultimoIngreso = null }) {
    this.#id = id;
    this.correo = correo;
    this.nombre = nombre || String(correo).split('@')[0];
    this.fotoUrl = fotoUrl;
    this.#googleId = googleId;
    this.#creadoEn = creadoEn;
    this.#ultimoIngreso = ultimoIngreso;
  }

  /** Construye la cuenta a partir de una fila de la tabla authentication.cuenta. */
  static desdeFila(fila) {
    return new Cuenta({
      id: fila.id,
      correo: fila.correo,
      nombre: fila.nombre,
      fotoUrl: fila.foto_url,
      googleId: fila.google_id,
      creadoEn: fila.creado_en,
      ultimoIngreso: fila.ultimo_ingreso,
    });
  }

  get id() { return this.#id; }
  get correo() { return this.#correo; }
  get nombre() { return this.#nombre; }
  get fotoUrl() { return this.#fotoUrl; }
  get googleId() { return this.#googleId; }

  set correo(valor) {
    this.#correo = validarCorreo(valor);
  }

  set nombre(valor) {
    // Google puede devolver nombres largos: se recortan al tamaño de la columna.
    const limpio = validarTexto(String(valor ?? ''), 'nombre', { requerido: true });
    this.#nombre = limpio.slice(0, 150);
  }

  set fotoUrl(valor) {
    this.#fotoUrl = typeof valor === 'string' && valor.startsWith('https://') ? valor.slice(0, 500) : null;
  }

  /** Datos que se pueden mostrar. No incluye el identificador interno de Google. */
  aPerfilPublico() {
    return {
      id: this.#id,
      correo: this.#correo,
      nombre: this.#nombre,
      fotoUrl: this.#fotoUrl,
      creadoEn: this.#creadoEn,
      ultimoIngreso: this.#ultimoIngreso,
    };
  }

  toJSON() {
    return this.aPerfilPublico();
  }
}

module.exports = Cuenta;
