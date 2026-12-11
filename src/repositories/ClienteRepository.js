const BaseRepository = require('./BaseRepository');
const Cliente = require('../models/Cliente');

// sql(COLUMNAS) genera la lista de columnas como identificadores escapados (no son valores).
const COLUMNAS = ['id', 'cuenta_id', 'documento', 'nombre', 'direccion', 'ciudad', 'telefono', 'estado', 'creado_en'];

class ClienteRepository extends BaseRepository {
  async listarActivos() {
    const filas = await this.sql`
      SELECT ${this.sql(COLUMNAS)}
      FROM servicios_publicos.cliente
      WHERE estado = 1
      ORDER BY nombre
    `;
    return filas.map(Cliente.desdeFila);
  }

  /** Devuelve el cliente aunque esté inactivo; el service decide qué hacer. */
  async buscarPorId(id) {
    const filas = await this.sql`
      SELECT ${this.sql(COLUMNAS)}
      FROM servicios_publicos.cliente
      WHERE id = ${id}
    `;
    return filas.length ? Cliente.desdeFila(filas[0]) : null;
  }

  async buscarPorDocumento(documento) {
    const filas = await this.sql`
      SELECT ${this.sql(COLUMNAS)}
      FROM servicios_publicos.cliente
      WHERE documento = ${documento}
    `;
    return filas.length ? Cliente.desdeFila(filas[0]) : null;
  }

  async crear(cliente) {
    const filas = await this.sql`
      INSERT INTO servicios_publicos.cliente (cuenta_id, documento, nombre, direccion, ciudad, telefono)
      VALUES (${cliente.cuentaId}, ${cliente.documento}, ${cliente.nombre}, ${cliente.direccion}, ${cliente.ciudad}, ${cliente.telefono})
      RETURNING ${this.sql(COLUMNAS)}
    `;
    return Cliente.desdeFila(filas[0]);
  }

  async actualizar(cliente) {
    const filas = await this.sql`
      UPDATE servicios_publicos.cliente SET
        documento = ${cliente.documento},
        nombre = ${cliente.nombre},
        direccion = ${cliente.direccion},
        ciudad = ${cliente.ciudad},
        telefono = ${cliente.telefono},
        estado = ${cliente.estado},
        actualizado_en = NOW()
      WHERE id = ${cliente.id}
      RETURNING ${this.sql(COLUMNAS)}
    `;
    return filas.length ? Cliente.desdeFila(filas[0]) : null;
  }

  /** Borrado lógico: estado = 0. */
  async eliminar(id) {
    const filas = await this.sql`
      UPDATE servicios_publicos.cliente
      SET estado = 0, actualizado_en = NOW()
      WHERE id = ${id} AND estado = 1
      RETURNING id
    `;
    return filas.length === 1;
  }
}

module.exports = ClienteRepository;
