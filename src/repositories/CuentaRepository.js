const BaseDatos = require('../config/baseDatos');
const Cuenta = require('../models/Cuenta');

/**
 * PATRÓN REPOSITORY
 * Todo el SQL de las cuentas vive aquí. Los services trabajan con objetos Cuenta
 * y no saben cómo ni dónde se guardan.
 */
class CuentaRepository {
  #sql;

  constructor(baseDatos = BaseDatos.obtenerInstancia()) {
    this.#sql = baseDatos.sql;
  }

  async buscarPorId(id) {
    const filas = await this.#sql`
      SELECT id, correo, nombre, foto_url, google_id, creado_en, ultimo_ingreso
      FROM authentication.cuenta
      WHERE id = ${id}
    `;
    return filas.length ? Cuenta.desdeFila(filas[0]) : null;
  }

  /**
   * El correo identifica la cuenta: si existe se reutiliza (y se actualizan
   * nombre, foto y último ingreso); si no existe se crea.
   * Devuelve { cuenta, creada }.
   */
  async crearOReutilizarPorCorreo(cuenta) {
    const filas = await this.#sql`
      INSERT INTO authentication.cuenta (correo, nombre, foto_url, google_id)
      VALUES (${cuenta.correo}, ${cuenta.nombre}, ${cuenta.fotoUrl}, ${cuenta.googleId})
      ON CONFLICT (correo) DO UPDATE SET
        nombre         = EXCLUDED.nombre,
        foto_url       = EXCLUDED.foto_url,
        google_id      = COALESCE(authentication.cuenta.google_id, EXCLUDED.google_id),
        ultimo_ingreso = NOW()
      RETURNING id, correo, nombre, foto_url, google_id, creado_en, ultimo_ingreso,
                (xmax = 0) AS creada
    `;
    return { cuenta: Cuenta.desdeFila(filas[0]), creada: filas[0].creada };
  }
}

module.exports = CuentaRepository;
