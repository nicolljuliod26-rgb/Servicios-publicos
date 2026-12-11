const BaseDatos = require('../config/baseDatos');

/**
 * PATRÓN REPOSITORY
 * Guarda en la base de datos (no en memoria) los valores `state` y los códigos
 * de un solo uso: así funcionan aunque el servicio se reinicie o tenga varias instancias.
 */
class OAuthRepository {
  #sql;

  constructor(baseDatos = BaseDatos.obtenerInstancia()) {
    this.#sql = baseDatos.sql;
  }

  async guardarEstado(state, minutos) {
    await this.#sql`
      INSERT INTO authentication.oauth_estado (state, expira_en)
      VALUES (${state}, NOW() + make_interval(mins => ${minutos}))
    `;
  }

  /** Borra el state y devuelve true solo si existía y no había vencido (un solo uso). */
  async consumirEstado(state) {
    const filas = await this.#sql`
      DELETE FROM authentication.oauth_estado
      WHERE state = ${state} AND expira_en > NOW()
      RETURNING state
    `;
    return filas.length === 1;
  }

  async guardarCodigo(codigo, cuentaId, minutos) {
    await this.#sql`
      INSERT INTO authentication.codigo_unico (codigo, cuenta_id, expira_en)
      VALUES (${codigo}, ${cuentaId}, NOW() + make_interval(mins => ${minutos}))
    `;
  }

  /**
   * Marca el código como usado en una sola sentencia (atómica): si dos peticiones
   * llegan a la vez con el mismo código, solo una lo obtiene.
   * Devuelve el id de la cuenta o null si el código no existe, ya se usó o venció.
   */
  async consumirCodigo(codigo) {
    const filas = await this.#sql`
      UPDATE authentication.codigo_unico
      SET usado = TRUE
      WHERE codigo = ${codigo} AND usado = FALSE AND expira_en > NOW()
      RETURNING cuenta_id
    `;
    return filas.length ? filas[0].cuenta_id : null;
  }

  async limpiarVencidos() {
    await this.#sql`DELETE FROM authentication.oauth_estado WHERE expira_en < NOW()`;
    await this.#sql`
      DELETE FROM authentication.codigo_unico
      WHERE expira_en < NOW() - INTERVAL '1 day'
    `;
  }
}

module.exports = OAuthRepository;
