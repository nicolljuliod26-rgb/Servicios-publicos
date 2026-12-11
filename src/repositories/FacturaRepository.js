const BaseRepository = require('./BaseRepository');
const Factura = require('../models/Factura');

class FacturaRepository extends BaseRepository {
  async listarPorCliente(clienteId) {
    const filas = await this.sql`
      SELECT f.*, s.tipo AS servicio_tipo
      FROM servicios_publicos.factura f
      JOIN servicios_publicos.servicio_contratado s ON s.id = f.servicio_id
      WHERE f.cliente_id = ${clienteId}
      ORDER BY f.periodo DESC, s.tipo
    `;
    return filas.map((fila) => {
      const json = Factura.desdeFila(fila).toJSON();
      return { ...json, servicioTipo: fila.servicio_tipo };
    });
  }

  /** Factura con los datos del cliente, el servicio y la lectura (para el detalle y el PDF). */
  async buscarPorId(id) {
    const filas = await this.sql`
      SELECT f.*,
             c.documento AS cliente_documento, c.nombre AS cliente_nombre,
             c.direccion AS cliente_direccion, c.ciudad AS cliente_ciudad,
             s.tipo AS servicio_tipo, s.numero_medidor,
             co.fecha_lectura
      FROM servicios_publicos.factura f
      JOIN servicios_publicos.cliente c ON c.id = f.cliente_id
      JOIN servicios_publicos.servicio_contratado s ON s.id = f.servicio_id
      JOIN servicios_publicos.consumo co ON co.id = f.consumo_id
      WHERE f.id = ${id}
    `;
    return filas.length ? Factura.desdeFila(filas[0]) : null;
  }

  async existeParaConsumo(consumoId) {
    const filas = await this.sql`SELECT 1 FROM servicios_publicos.factura WHERE consumo_id = ${consumoId}`;
    return filas.length > 0;
  }

  async crear(factura) {
    const filas = await this.sql`
      INSERT INTO servicios_publicos.factura
        (consumo_id, cliente_id, servicio_id, periodo, cantidad, unidad, cargo_fijo,
         valor_consumo, valor_total, detalle_tarifa, fecha_vencimiento)
      VALUES
        (${factura.consumoId}, ${factura.clienteId}, ${factura.servicioId}, ${factura.periodo},
         ${factura.cantidad}, ${factura.unidad}, ${factura.cargoFijo}, ${factura.valorConsumo},
         ${factura.valorTotal}, ${factura.detalleTarifa}, ${factura.fechaVencimiento})
      RETURNING id
    `;
    return this.buscarPorId(filas[0].id);
  }

  /** Solo cambia el estado de pago (la condición evita pagar dos veces). */
  async actualizar(factura) {
    const filas = await this.sql`
      UPDATE servicios_publicos.factura
      SET estado = ${factura.estado}, fecha_pago = CASE WHEN ${factura.estado} = 'pagada' THEN NOW() ELSE NULL END
      WHERE id = ${factura.id} AND estado <> ${factura.estado}
      RETURNING id
    `;
    return filas.length ? this.buscarPorId(filas[0].id) : null;
  }

  async eliminar() {
    throw new Error('Las facturas no se eliminan');
  }
}

module.exports = FacturaRepository;
