const BaseRepository = require('./BaseRepository');
const ServicioContratado = require('../models/ServicioContratado');

class ServicioRepository extends BaseRepository {
  /** Servicios de clientes activos, con el nombre del cliente. */
  async listar() {
    const filas = await this.sql`
      SELECT s.id, s.cliente_id, s.tipo, s.numero_medidor, s.estado, s.fecha_inicio,
             c.nombre AS cliente_nombre
      FROM servicios_publicos.servicio_contratado s
      JOIN servicios_publicos.cliente c ON c.id = s.cliente_id
      WHERE c.estado = 1
      ORDER BY c.nombre, s.tipo
    `;
    return filas.map(ServicioContratado.desdeFila);
  }

  async listarPorCliente(clienteId) {
    const filas = await this.sql`
      SELECT id, cliente_id, tipo, numero_medidor, estado, fecha_inicio
      FROM servicios_publicos.servicio_contratado
      WHERE cliente_id = ${clienteId}
      ORDER BY estado DESC, tipo
    `;
    return filas.map(ServicioContratado.desdeFila);
  }

  async buscarPorId(id) {
    const filas = await this.sql`
      SELECT s.id, s.cliente_id, s.tipo, s.numero_medidor, s.estado, s.fecha_inicio,
             c.nombre AS cliente_nombre
      FROM servicios_publicos.servicio_contratado s
      JOIN servicios_publicos.cliente c ON c.id = s.cliente_id
      WHERE s.id = ${id}
    `;
    return filas.length ? ServicioContratado.desdeFila(filas[0]) : null;
  }

  /** ¿El cliente ya tiene un servicio ACTIVO de ese tipo? (se puede excluir un id al editar) */
  async existeActivoDelTipo(clienteId, tipo, excluirId = 0) {
    const filas = await this.sql`
      SELECT 1
      FROM servicios_publicos.servicio_contratado
      WHERE cliente_id = ${clienteId} AND tipo = ${tipo} AND estado = 1 AND id <> ${excluirId}
      LIMIT 1
    `;
    return filas.length > 0;
  }

  async tieneConsumosOFacturas(id) {
    const [fila] = await this.sql`
      SELECT
        EXISTS (SELECT 1 FROM servicios_publicos.consumo WHERE servicio_id = ${id}) AS tiene_consumos,
        EXISTS (SELECT 1 FROM servicios_publicos.factura WHERE servicio_id = ${id}) AS tiene_facturas
    `;
    return fila.tiene_consumos || fila.tiene_facturas;
  }

  async crear(servicio) {
    const filas = await this.sql`
      INSERT INTO servicios_publicos.servicio_contratado (cliente_id, tipo, numero_medidor, estado, fecha_inicio)
      VALUES (${servicio.clienteId}, ${servicio.tipo}, ${servicio.numeroMedidor}, ${servicio.estado}, ${servicio.fechaInicio})
      RETURNING id
    `;
    return this.buscarPorId(filas[0].id);
  }

  async actualizar(servicio) {
    const filas = await this.sql`
      UPDATE servicios_publicos.servicio_contratado SET
        tipo = ${servicio.tipo},
        numero_medidor = ${servicio.numeroMedidor},
        estado = ${servicio.estado},
        fecha_inicio = ${servicio.fechaInicio}
      WHERE id = ${servicio.id}
      RETURNING id
    `;
    return filas.length ? this.buscarPorId(filas[0].id) : null;
  }

  async eliminar(id) {
    const filas = await this.sql`
      DELETE FROM servicios_publicos.servicio_contratado WHERE id = ${id} RETURNING id
    `;
    return filas.length === 1;
  }
}

module.exports = ServicioRepository;
