const { ReporteBase } = require('./ReporteBase');
const { moneda, numero, nombrePeriodo, fechaCorta } = require('../utils/formato');

class ReporteFactura extends ReporteBase {
  constructor() {
    super('Factura de servicios públicos');
  }

  static numeroFactura(id) {
    return `FAC-${String(id).padStart(6, '0')}`;
  }

  tituloPara(factura) {
    return `Factura N.° ${ReporteFactura.numeroFactura(factura.id)}`;
  }

  /** @param {object} factura respuesta de GET /api/facturas/:id de srv-servicios */
  dibujarCuerpo(factura) {
    this.seccion('Datos del cliente');
    this.pares([
      ['Nombre', factura.cliente?.nombre],
      ['Documento', factura.cliente?.documento],
      ['Dirección', factura.cliente?.direccion],
      ['Ciudad', factura.cliente?.ciudad],
    ]);

    this.seccion('Servicio facturado');
    this.pares([
      ['Servicio', factura.servicio?.tipo],
      ['Medidor', factura.servicio?.numeroMedidor],
      ['Periodo', nombrePeriodo(factura.periodo)],
      ['Fecha de lectura', fechaCorta(factura.consumo?.fechaLectura)],
      ['Consumo', `${numero(factura.cantidad)} ${factura.unidad}`],
      ['Fecha de emisión', fechaCorta(factura.fechaEmision)],
    ]);

    this.seccion('Liquidación');
    this.tabla(
      [
        { titulo: 'Concepto', ancho: 0.22 },
        { titulo: 'Detalle', ancho: 0.53 },
        { titulo: 'Valor', ancho: 0.25, alinear: 'right' },
      ],
      [
        ['Cargo fijo', factura.cargoFijo > 0 ? 'Valor mensual fijo del servicio' : 'Este servicio no tiene cargo fijo', moneda(factura.cargoFijo)],
        ['Consumo', `${numero(factura.cantidad)} ${factura.unidad} liquidados con la tarifa vigente`, moneda(factura.valorConsumo)],
        ['Total a pagar', '', moneda(factura.valorTotal)],
      ],
      { resaltar: [2] }
    );
    this.parrafo(`Tarifa aplicada: ${factura.detalleTarifa}`, { tamano: 9 });

    this.seccion('Estado de pago');
    if (factura.estado === 'pagada') {
      this.recuadro(`PAGADA. Pago registrado el ${fechaCorta(factura.fechaPago)}.`, { fondo: '#E8F5E9', borde: '#2E7D32', color: '#1B5E20' });
    } else {
      this.recuadro(`PENDIENTE DE PAGO. Fecha límite: ${fechaCorta(factura.fechaVencimiento)}.`, { fondo: '#FFF3E0', borde: '#E65100', color: '#BF360C' });
    }

    this.doc.moveDown(0.6);
    this.parrafo('El valor fue calculado por el servidor a partir de la lectura registrada y la tarifa del tipo de servicio. Tarifas ficticias con fines académicos.', { tamano: 8, fuente: 'Helvetica-Oblique' });
  }
}

module.exports = ReporteFactura;
