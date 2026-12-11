const BaseRepository = require('./BaseRepository');
const Pqrs = require('../models/Pqrs');

class PqrsRepository extends BaseRepository {
  /** Lista todas las PQRS o solo las de un estado ('abierta' | 'respondida'). */
  async listar(estado = null) {
    const filas = await this.sql`
      SELECT p.*, c.nombre AS cliente_nombre
      FROM servicios_publicos.pqrs p
      JOIN servicios_publicos.cliente c ON c.id = p.cliente_id
      ${estado ? this.sql`WHERE p.estado = ${estado}` : this.sql``}
      ORDER BY p.fecha_creacion DESC
    `;
    return filas.map(Pqrs.desdeFila);
  }

  async buscarPorId(id) {
    const filas = await this.sql`
      SELECT p.*, c.nombre AS cliente_nombre
      FROM servicios_publicos.pqrs p
      JOIN servicios_publicos.cliente c ON c.id = p.cliente_id
      WHERE p.id = ${id}
    `;
    return filas.length ? Pqrs.desdeFila(filas[0]) : null;
  }

  async crear(pqrs) {
    // El estado no se envía: la columna nace con 'abierta' por defecto.
    const filas = await this.sql`
      INSERT INTO servicios_publicos.pqrs (cliente_id, tipo, asunto, descripcion, cuenta_id)
      VALUES (${pqrs.clienteId}, ${pqrs.tipo}, ${pqrs.asunto}, ${pqrs.descripcion}, ${pqrs.cuentaId})
      RETURNING id
    `;
    return this.buscarPorId(filas[0].id);
  }

  async actualizar(pqrs) {
    const filas = await this.sql`
      UPDATE servicios_publicos.pqrs SET
        tipo = ${pqrs.tipo},
        asunto = ${pqrs.asunto},
        descripcion = ${pqrs.descripcion}
      WHERE id = ${pqrs.id} AND estado = 'abierta'
      RETURNING id
    `;
    return filas.length ? this.buscarPorId(filas[0].id) : null;
  }

  /** Registra la respuesta solo si sigue abierta (evita responder dos veces a la vez). */
  async guardarRespuesta(pqrs) {
    const filas = await this.sql`
      UPDATE servicios_publicos.pqrs SET
        estado = 'respondida',
        respuesta = ${pqrs.respuesta},
        respondida_por = ${pqrs.respondidaPor},
        fecha_respuesta = NOW()
      WHERE id = ${pqrs.id} AND estado = 'abierta'
      RETURNING id
    `;
    return filas.length ? this.buscarPorId(filas[0].id) : null;
  }

  async eliminar(id) {
    const filas = await this.sql`
      DELETE FROM servicios_publicos.pqrs WHERE id = ${id} AND estado = 'abierta' RETURNING id
    `;
    return filas.length === 1;
  }
}

module.exports = PqrsRepository;
