const BaseDatos = require('../config/baseDatos');

/**
 * PATRÓN REPOSITORY (interfaz común)
 * Problema: si el SQL estuviera repartido en los services, cambiar una tabla o
 * una consulta obligaría a revisar toda la lógica de negocio.
 * Solución: cada entidad tiene un repositorio que hereda esta interfaz común
 * (buscarPorId, crear, actualizar, eliminar). Los services solo conocen objetos del dominio.
 */
class BaseRepository {
  #sql;

  constructor(baseDatos = BaseDatos.obtenerInstancia()) {
    if (new.target === BaseRepository) {
      throw new Error('BaseRepository es abstracto: cree un repositorio concreto');
    }
    this.#sql = baseDatos.sql;
  }

  /** Acceso a la función etiquetada de postgres para las subclases. */
  get sql() {
    return this.#sql;
  }

  // Métodos que cada repositorio concreto debe implementar.
  async buscarPorId(id) { throw new Error(`${this.constructor.name}.buscarPorId no implementado (${id})`); }
  async crear(entidad) { throw new Error(`${this.constructor.name}.crear no implementado (${entidad})`); }
  async actualizar(entidad) { throw new Error(`${this.constructor.name}.actualizar no implementado (${entidad})`); }
  async eliminar(id) { throw new Error(`${this.constructor.name}.eliminar no implementado (${id})`); }
}

module.exports = BaseRepository;
