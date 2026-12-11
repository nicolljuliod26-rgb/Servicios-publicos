const { ReporteBase } = require('./ReporteBase');
const { numero, nombrePeriodo, fechaCorta } = require('../utils/formato');

/** Variación porcentual frente a la lectura anterior del mismo servicio. */
function variacion(actual, anterior) {
  if (!anterior) return '—';
  const cambio = ((actual - anterior) / anterior) * 100;
  const signo = cambio > 0 ? '+' : '';
  return `${signo}${numero(Math.round(cambio * 10) / 10)} %`;
}

class ReporteConsumos extends ReporteBase {
  constructor() {
    super('Historial de consumos');
  }

  /**
   * @param {object} datos { cliente, servicios: [{ tipo, unidad, numeroMedidor, estado, consumos }], analisis }
   */
  dibujarCuerpo({ cliente, servicios, analisis }) {
    this.seccion('Datos del cliente');
    this.pares([
      ['Nombre', cliente.nombre],
      ['Documento', cliente.documento],
      ['Dirección', cliente.direccion],
      ['Ciudad', cliente.ciudad],
    ]);

    this.seccion('Consumos por periodo y servicio');
    if (servicios.length === 0) {
      this.tabla([{ titulo: 'Servicio', ancho: 1 }], [], { vacio: 'Sin registros: el cliente no tiene servicios contratados.' });
    }

    for (const servicio of servicios) {
      const estado = servicio.estado === 1 ? '' : ' (inactivo)';
      this.subtitulo(`${servicio.tipo} · medidor ${servicio.numeroMedidor}${estado}`);
      const filas = servicio.consumos.map((c, i) => [
        nombrePeriodo(c.periodo),
        fechaCorta(c.fechaLectura),
        `${numero(c.cantidad)} ${servicio.unidad}`,
        variacion(c.cantidad, servicio.consumos[i - 1]?.cantidad),
        c.clima?.temperaturaPromedio === null || c.clima?.temperaturaPromedio === undefined ? 'Sin dato' : `${numero(c.clima.temperaturaPromedio)} °C`,
        c.clima?.precipitacionTotal === null || c.clima?.precipitacionTotal === undefined ? 'Sin dato' : `${numero(c.clima.precipitacionTotal)} mm`,
      ]);
      this.tabla(
        [
          { titulo: 'Periodo', ancho: 0.2 },
          { titulo: 'Fecha de lectura', ancho: 0.16 },
          { titulo: 'Consumo', ancho: 0.17, alinear: 'right' },
          { titulo: 'Variación', ancho: 0.13, alinear: 'right' },
          { titulo: 'Temp. media', ancho: 0.16, alinear: 'right' },
          { titulo: 'Lluvia', ancho: 0.18, alinear: 'right' },
        ],
        filas,
        { vacio: 'Sin registros' }
      );
    }

    this.parrafo(
      'Clima: dato de la API gratuita Open-Meteo para la ciudad del cliente. Temperatura media y lluvia acumulada de los 30 días anteriores a cada lectura. "Sin dato" indica que la API no respondió al registrar la lectura.',
      { tamano: 8, fuente: 'Helvetica-Oblique' }
    );

    this.seccion('Análisis de la tendencia y recomendación de ahorro');
    this.bloqueIA(analisis);
  }
}

module.exports = ReporteConsumos;
