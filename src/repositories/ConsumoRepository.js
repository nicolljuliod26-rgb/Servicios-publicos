const BaseRepository = require('./BaseRepository');
const Consumo = require('../models/Consumo');

class ConsumoRepository extends BaseRepository {
  /** Consumos de un servicio, con el tipo de servicio y la factura (si existe). */
  async listarPorServicio(servicioId) {
    const filas = await this.sql`
      SELECT co.id, co.servicio_id, co.periodo, co.fecha_lectura, co.cantidad,
             co.temperatura_promedio, co.precipitacion_total, co.ciudad_clima,
             s.tipo, f.id AS factura_id
      FROM servicios_publicos.consumo co
      JOIN servicios_publicos.servicio_contratado s ON s.id = co.servicio_id
      LEFT JOIN servicios_publicos.factura f ON f.consumo_id = co.id
      WHERE co.servicio_id = ${servicioId}
      ORDER BY co.periodo
    `;
    return filas.map(Consumo.desdeFila);
  }

  async buscarPorId(id) {
    const filas = await this.sql`
      SELECT co.id, co.servicio_id, co.periodo, co.fecha_lectura, co.cantidad,
             co.temperatura_promedio, co.precipitacion_total, co.ciudad_clima,
             s.tipo, f.id AS factura_id
      FROM servicios_publicos.consumo co
      JOIN servicios_publicos.servicio_contratado s ON s.id = co.servicio_id
      LEFT JOIN servicios_publicos.factura f ON f.consumo_id = co.id
      WHERE co.id = ${id}
    `;
    return filas.length ? Consumo.desdeFila(filas[0]) : null;
  }

  async existePeriodo(servicioId, periodo, excluirId = 0) {
    const filas = await this.sql`
      SELECT 1 FROM servicios_publicos.consumo
      WHERE servicio_id = ${servicioId} AND periodo = ${periodo} AND id <> ${excluirId}
      LIMIT 1
    `;
    return filas.length > 0;
  }

  async crear(consumo) {
    const filas = await this.sql`
      INSERT INTO servicios_publicos.consumo
        (servicio_id, periodo, fecha_lectura, cantidad, temperatura_promedio, precipitacion_total, ciudad_clima)
      VALUES
        (${consumo.servicioId}, ${consumo.periodo}, ${consumo.fechaLectura}, ${consumo.cantidad},
         ${consumo.temperaturaPromedio}, ${consumo.precipitacionTotal}, ${consumo.ciudadClima})
      RETURNING id
    `;
    return this.buscarPorId(filas[0].id);
  }

  async actualizar(consumo) {
    const filas = await this.sql`
      UPDATE servicios_publicos.consumo SET
        periodo = ${consumo.periodo},
        fecha_lectura = ${consumo.fechaLectura},
        cantidad = ${consumo.cantidad},
        temperatura_promedio = ${consumo.temperaturaPromedio},
        precipitacion_total = ${consumo.precipitacionTotal},
        ciudad_clima = ${consumo.ciudadClima}
      WHERE id = ${consumo.id}
      RETURNING id
    `;
    return filas.length ? this.buscarPorId(filas[0].id) : null;
  }

  async eliminar(id) {
    const filas = await this.sql`DELETE FROM servicios_publicos.consumo WHERE id = ${id} RETURNING id`;
    return filas.length === 1;
  }
}

module.exports = ConsumoRepository;
