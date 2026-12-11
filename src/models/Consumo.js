const { validarId, validarNumeroPositivo, validarFecha } = require('../utils/validaciones');

const numeroONulo = (valor) => (valor === null || valor === undefined ? null : Number(valor));

/**
 * Lectura periódica de un servicio. El periodo (AAAA-MM) se deriva de la fecha
 * de lectura y el dato de clima lo asigna el sistema (nunca el cliente).
 */
class Consumo {
  #id;
  #servicioId;
  #cantidad;
  #fechaLectura;
  #temperaturaPromedio = null;
  #precipitacionTotal = null;
  #ciudadClima = null;
  #relacionados;

  constructor({ id = null, servicioId, cantidad, fechaLectura, temperaturaPromedio = null, precipitacionTotal = null, ciudadClima = null, relacionados = {} }) {
    this.#id = id;
    this.servicioId = servicioId;
    this.cantidad = cantidad;
    this.fechaLectura = fechaLectura;
    this.#temperaturaPromedio = numeroONulo(temperaturaPromedio);
    this.#precipitacionTotal = numeroONulo(precipitacionTotal);
    this.#ciudadClima = ciudadClima;
    this.#relacionados = relacionados;
  }

  static desdeFila(fila) {
    return new Consumo({
      id: fila.id,
      servicioId: fila.servicio_id,
      cantidad: Number(fila.cantidad),
      fechaLectura: fila.fecha_lectura,
      temperaturaPromedio: fila.temperatura_promedio,
      precipitacionTotal: fila.precipitacion_total,
      ciudadClima: fila.ciudad_clima,
      relacionados: {
        tipo: fila.tipo ?? undefined,
        facturaId: fila.factura_id ?? null,
      },
    });
  }

  get id() { return this.#id; }
  get servicioId() { return this.#servicioId; }
  get cantidad() { return this.#cantidad; }
  get fechaLectura() { return this.#fechaLectura; }
  get periodo() { return this.#fechaLectura.slice(0, 7); }
  get temperaturaPromedio() { return this.#temperaturaPromedio; }
  get precipitacionTotal() { return this.#precipitacionTotal; }
  get ciudadClima() { return this.#ciudadClima; }
  get facturado() { return Boolean(this.#relacionados.facturaId); }

  set servicioId(valor) { this.#servicioId = validarId(valor, 'servicioId'); }
  set cantidad(valor) { this.#cantidad = validarNumeroPositivo(valor, 'cantidad', { max: 9999999 }); }
  set fechaLectura(valor) { this.#fechaLectura = validarFecha(valor, 'fechaLectura', { noFutura: true }); }

  /** Guarda el resultado de Open-Meteo, o lo deja en null si la API no respondió. */
  asignarClima(datoClima) {
    this.#temperaturaPromedio = datoClima?.temperaturaPromedio ?? null;
    this.#precipitacionTotal = datoClima?.precipitacionTotal ?? null;
    this.#ciudadClima = datoClima?.ciudad ?? null;
  }

  actualizarCon(datos) {
    for (const campo of ['cantidad', 'fechaLectura']) {
      if (Object.hasOwn(datos, campo)) this[campo] = datos[campo];
    }
  }

  toJSON() {
    return {
      id: this.#id,
      servicioId: this.#servicioId,
      ...(this.#relacionados.tipo ? { tipo: this.#relacionados.tipo } : {}),
      periodo: this.periodo,
      fechaLectura: this.#fechaLectura,
      cantidad: this.#cantidad,
      clima: {
        disponible: this.#temperaturaPromedio !== null || this.#precipitacionTotal !== null,
        temperaturaPromedio: this.#temperaturaPromedio,
        precipitacionTotal: this.#precipitacionTotal,
        ciudad: this.#ciudadClima,
      },
      facturaId: this.#relacionados.facturaId ?? null,
    };
  }
}

module.exports = Consumo;
