const postgres = require('postgres');
const config = require('./env');

/**
 * PATRÓN SINGLETON
 * Problema: cada `postgres(...)` crea su propio pool de conexiones. Si cada
 * repositorio creara uno, se agotarían las conexiones del pooler de Supabase.
 * Solución: una única instancia compartida por todos los repositorios.
 */
class BaseDatos {
  static #instancia = null;
  #sql;

  constructor() {
    if (BaseDatos.#instancia) {
      throw new Error('Use BaseDatos.obtenerInstancia() en lugar de new BaseDatos()');
    }
    this.#sql = postgres({
      host: config.db.host,
      port: config.db.puerto,
      database: config.db.nombre,
      username: config.db.usuario,
      password: config.db.clave,
      ssl: config.db.ssl ? 'require' : false,
      prepare: config.db.prepare,
      max: 5,
      idle_timeout: 20,
      connect_timeout: 15,
      // Las columnas DATE se reciben como texto 'AAAA-MM-DD' para que no se
      // corran de día por la zona horaria al convertirlas a Date.
      types: {
        fecha: { to: 1082, from: [1082], serialize: (x) => x, parse: (x) => x },
      },
    });
  }

  static obtenerInstancia() {
    if (!BaseDatos.#instancia) {
      BaseDatos.#instancia = new BaseDatos();
    }
    return BaseDatos.#instancia;
  }

  /** Función etiquetada de `postgres`: los valores interpolados viajan como parámetros. */
  get sql() {
    return this.#sql;
  }

  async probarConexion() {
    await this.#sql`SELECT 1`;
  }

  async cerrar() {
    await this.#sql.end({ timeout: 5 });
  }
}

module.exports = BaseDatos;
