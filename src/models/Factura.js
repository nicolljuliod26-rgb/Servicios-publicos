const AppError = require('../errors/AppError');

/**
 * Factura de un consumo. Todos los valores los calcula el servidor:
 * no hay setters públicos para valores ni para el estado.
 * El único cambio permitido es marcarPagada().
 */
class Factura {
  #id;
  #consumoId;
  #clienteId;
  #servicioId;
  #periodo;
  #cantidad;
  #unidad;
  #cargoFijo;
  #valorConsumo;
  #valorTotal;
  #detalleTarifa;
  #estado;
  #fechaEmision;
  #fechaVencimiento;
  #fechaPago;
  #detalle;

  constructor(datos) {
    this.#id = datos.id ?? null;
    this.#consumoId = datos.consumoId;
    this.#clienteId = datos.clienteId;
    this.#servicioId = datos.servicioId;
    this.#periodo = datos.periodo;
    this.#cantidad = Number(datos.cantidad);
    this.#unidad = datos.unidad;
    this.#cargoFijo = Number(datos.cargoFijo);
    this.#valorConsumo = Number(datos.valorConsumo);
    this.#valorTotal = Number(datos.valorTotal);
    this.#detalleTarifa = datos.detalleTarifa;
    this.#estado = datos.estado ?? 'pendiente';
    this.#fechaEmision = datos.fechaEmision ?? null;
    this.#fechaVencimiento = datos.fechaVencimiento;
    this.#fechaPago = datos.fechaPago ?? null;
    this.#detalle = datos.detalle ?? null;
  }

  static desdeFila(fila) {
    const factura = new Factura({
      id: fila.id,
      consumoId: fila.consumo_id,
      clienteId: fila.cliente_id,
      servicioId: fila.servicio_id,
      periodo: fila.periodo,
      cantidad: fila.cantidad,
      unidad: fila.unidad,
      cargoFijo: fila.cargo_fijo,
      valorConsumo: fila.valor_consumo,
      valorTotal: fila.valor_total,
      detalleTarifa: fila.detalle_tarifa,
      estado: fila.estado,
      fechaEmision: fila.fecha_emision,
      fechaVencimiento: fila.fecha_vencimiento,
      fechaPago: fila.fecha_pago,
    });
    // Datos relacionados cuando la consulta trae los JOIN (detalle de la factura).
    if (fila.cliente_nombre !== undefined) {
      factura.#detalle = {
        cliente: {
          id: fila.cliente_id,
          documento: fila.cliente_documento,
          nombre: fila.cliente_nombre,
          direccion: fila.cliente_direccion,
          ciudad: fila.cliente_ciudad,
        },
        servicio: { id: fila.servicio_id, tipo: fila.servicio_tipo, numeroMedidor: fila.numero_medidor },
        consumo: { id: fila.consumo_id, fechaLectura: fila.fecha_lectura },
      };
    }
    return factura;
  }

  get id() { return this.#id; }
  get consumoId() { return this.#consumoId; }
  get clienteId() { return this.#clienteId; }
  get servicioId() { return this.#servicioId; }
  get periodo() { return this.#periodo; }
  get cantidad() { return this.#cantidad; }
  get unidad() { return this.#unidad; }
  get cargoFijo() { return this.#cargoFijo; }
  get valorConsumo() { return this.#valorConsumo; }
  get valorTotal() { return this.#valorTotal; }
  get detalleTarifa() { return this.#detalleTarifa; }
  get estado() { return this.#estado; }
  get fechaVencimiento() { return this.#fechaVencimiento; }

  marcarPagada() {
    if (this.#estado === 'pagada') {
      throw AppError.conflicto('La factura ya está pagada');
    }
    this.#estado = 'pagada';
  }

  toJSON() {
    const json = {
      id: this.#id,
      consumoId: this.#consumoId,
      clienteId: this.#clienteId,
      servicioId: this.#servicioId,
      periodo: this.#periodo,
      cantidad: this.#cantidad,
      unidad: this.#unidad,
      cargoFijo: this.#cargoFijo,
      valorConsumo: this.#valorConsumo,
      valorTotal: this.#valorTotal,
      detalleTarifa: this.#detalleTarifa,
      estado: this.#estado,
      fechaEmision: this.#fechaEmision,
      fechaVencimiento: this.#fechaVencimiento,
      fechaPago: this.#fechaPago,
    };
    if (this.#detalle) Object.assign(json, this.#detalle);
    return json;
  }
}

module.exports = Factura;
