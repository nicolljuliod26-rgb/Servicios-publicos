const PDFDocument = require('pdfkit');
const { textoSeguro, fechaHora } = require('../utils/formato');

const EMPRESA = 'Servicios Públicos Integrados S.A. E.S.P. (empresa ficticia)';
const COLOR = Object.freeze({
  primario: '#1F4E79',
  texto: '#222222',
  suave: '#5F6B76',
  borde: '#C9D3DD',
  zebra: '#F2F5F8',
  iaFondo: '#FFF8E6',
  iaBorde: '#D9A21B',
  fijoFondo: '#F1F1F1',
  fijoBorde: '#9E9E9E',
});

/**
 * Clase base de los tres reportes (patrón Template Method).
 * generar() define el orden fijo: encabezado -> cuerpo -> pies de página.
 * Cada reporte concreto solo implementa dibujarCuerpo().
 * También ofrece utilidades de maquetación que evitan textos cortados o superpuestos:
 * cada bloque mide su alto antes de dibujarse y, si no cabe, pasa a una página nueva.
 */
class ReporteBase {
  #doc = null;
  #titulo;

  constructor(titulo) {
    if (new.target === ReporteBase) throw new Error('ReporteBase es abstracta');
    this.#titulo = titulo;
  }

  get titulo() { return this.#titulo; }
  get doc() { return this.#doc; }
  get anchoUtil() { return this.#doc.page.width - this.#doc.page.margins.left - this.#doc.page.margins.right; }
  get izquierda() { return this.#doc.page.margins.left; }
  get limiteInferior() { return this.#doc.page.height - this.#doc.page.margins.bottom; }

  /** Método plantilla: genera el PDF completo en memoria y devuelve un Buffer. */
  async generar(datos, contexto) {
    this.#titulo = this.tituloPara(datos);
    this.#doc = new PDFDocument({
      size: 'LETTER',
      margins: { top: 50, bottom: 60, left: 50, right: 50 },
      bufferPages: true, // necesario para escribir "Página X de Y" al final
      info: { Title: textoSeguro(this.#titulo), Author: textoSeguro(EMPRESA), Creator: 'srv-reportes (pdfkit)' },
    });

    const partes = [];
    const terminado = new Promise((resolver, rechazar) => {
      this.#doc.on('data', (parte) => partes.push(parte));
      this.#doc.on('end', () => resolver(Buffer.concat(partes)));
      this.#doc.on('error', rechazar);
    });

    this.dibujarEncabezado(contexto);
    this.dibujarCuerpo(datos, contexto);
    this.dibujarPiesDePagina();
    this.#doc.end();
    return terminado;
  }

  /** Gancho opcional: un reporte puede armar su título con los datos (por ejemplo, el número de factura). */
  // eslint-disable-next-line no-unused-vars
  tituloPara(datos) {
    return this.#titulo;
  }

  // eslint-disable-next-line no-unused-vars
  dibujarCuerpo(datos, contexto) {
    throw new Error(`${this.constructor.name}.dibujarCuerpo no implementado`);
  }

  dibujarEncabezado(contexto) {
    const doc = this.#doc;
    doc.rect(0, 0, doc.page.width, 8).fill(COLOR.primario);
    doc.fillColor(COLOR.suave).font('Helvetica').fontSize(9)
      .text(textoSeguro(EMPRESA), this.izquierda, 30, { width: this.anchoUtil });
    doc.moveDown(0.3);
    doc.fillColor(COLOR.primario).font('Helvetica-Bold').fontSize(18)
      .text(textoSeguro(this.#titulo), { width: this.anchoUtil });
    doc.moveDown(0.3);
    doc.fillColor(COLOR.texto).font('Helvetica').fontSize(9)
      .text(textoSeguro(`Generado: ${fechaHora(contexto.fechaGeneracion)} (hora de Colombia)`), { width: this.anchoUtil })
      .text(textoSeguro(`Solicitado por: ${contexto.correo}`), { width: this.anchoUtil });
    doc.moveDown(0.5);
    this.linea(COLOR.primario, 1.2);
    doc.moveDown(0.4);
  }

  /** "Página X de Y" en todas las páginas (se escribe al final, con las páginas en búfer). */
  dibujarPiesDePagina() {
    const doc = this.#doc;
    const rango = doc.bufferedPageRange();
    for (let i = rango.start; i < rango.start + rango.count; i += 1) {
      doc.switchToPage(i);
      const margenOriginal = doc.page.margins.bottom;
      doc.page.margins.bottom = 0; // permite escribir en el margen sin crear otra página
      const y = doc.page.height - 38;
      doc.moveTo(this.izquierda, y - 6).lineTo(this.izquierda + this.anchoUtil, y - 6)
        .lineWidth(0.5).strokeColor(COLOR.borde).stroke();
      doc.font('Helvetica').fontSize(8).fillColor(COLOR.suave)
        .text(textoSeguro(this.#titulo), this.izquierda, y, { width: this.anchoUtil * 0.7, lineBreak: false, ellipsis: true })
        .text(`Página ${i - rango.start + 1} de ${rango.count}`, this.izquierda, y, { width: this.anchoUtil, align: 'right', lineBreak: false });
      doc.page.margins.bottom = margenOriginal;
    }
  }

  // ------------------------------------------------------------------
  // Utilidades de maquetación
  // ------------------------------------------------------------------

  asegurarEspacio(alto) {
    if (this.#doc.y + alto > this.limiteInferior) {
      this.#doc.addPage();
    }
  }

  linea(color = COLOR.borde, grosor = 0.5) {
    const y = this.#doc.y;
    this.#doc.moveTo(this.izquierda, y).lineTo(this.izquierda + this.anchoUtil, y)
      .lineWidth(grosor).strokeColor(color).stroke();
  }

  seccion(titulo) {
    this.asegurarEspacio(60); // título + al menos un par de líneas debajo
    this.#doc.moveDown(0.8);
    this.#doc.x = this.izquierda;
    this.#doc.fillColor(COLOR.primario).font('Helvetica-Bold').fontSize(12)
      .text(textoSeguro(titulo), { width: this.anchoUtil });
    this.#doc.moveDown(0.15);
    this.linea();
    this.#doc.moveDown(0.4);
  }

  subtitulo(texto) {
    this.asegurarEspacio(50);
    this.#doc.moveDown(0.4);
    this.#doc.x = this.izquierda;
    this.#doc.fillColor(COLOR.texto).font('Helvetica-Bold').fontSize(10.5)
      .text(textoSeguro(texto), { width: this.anchoUtil });
    this.#doc.moveDown(0.25);
  }

  parrafo(texto, { tamano = 9.5, fuente = 'Helvetica', color = COLOR.texto } = {}) {
    const doc = this.#doc;
    doc.font(fuente).fontSize(tamano);
    const limpio = textoSeguro(texto);
    this.asegurarEspacio(Math.min(doc.heightOfString(limpio, { width: this.anchoUtil }), 120));
    doc.x = this.izquierda;
    doc.fillColor(color).text(limpio, { width: this.anchoUtil });
  }

  /** Pares etiqueta/valor en dos columnas. */
  pares(lista) {
    const doc = this.#doc;
    const anchoColumna = this.anchoUtil / 2;
    const anchoEtiqueta = 95;
    const anchoValor = anchoColumna - anchoEtiqueta - 10;

    for (let i = 0; i < lista.length; i += 2) {
      const fila = lista.slice(i, i + 2).map(([etiqueta, valor]) => [textoSeguro(etiqueta), textoSeguro(valor ?? '—') || '—']);
      doc.fontSize(9.5);
      const alto = Math.max(...fila.map(([etiqueta, valor]) => Math.max(
        doc.font('Helvetica-Bold').heightOfString(etiqueta, { width: anchoEtiqueta }),
        doc.font('Helvetica').heightOfString(valor, { width: anchoValor })
      ))) + 5;
      this.asegurarEspacio(alto);
      const y = doc.y;
      fila.forEach(([etiqueta, valor], columna) => {
        const x = this.izquierda + columna * anchoColumna;
        doc.font('Helvetica-Bold').fillColor(COLOR.suave).text(etiqueta, x, y, { width: anchoEtiqueta });
        doc.font('Helvetica').fillColor(COLOR.texto).text(valor, x + anchoEtiqueta, y, { width: anchoValor });
      });
      doc.y = y + alto;
    }
    doc.x = this.izquierda;
  }

  /**
   * Tabla con encabezado repetido en cada página y filas de alto variable.
   * columnas: [{ titulo, ancho (fracción del ancho útil), alinear }]
   * opciones.resaltar: índices de filas en negrita (por ejemplo, el total).
   */
  tabla(columnas, filas, { vacio = 'Sin registros', resaltar = [] } = {}) {
    const doc = this.#doc;
    const relleno = 4;
    const anchos = columnas.map((c) => c.ancho * this.anchoUtil);
    const tamano = 8.8;

    const medirFila = (celdas, fuente) => {
      doc.font(fuente).fontSize(tamano);
      return Math.max(...celdas.map((celda, i) => doc.heightOfString(celda, { width: anchos[i] - relleno * 2 }))) + relleno * 2;
    };

    const dibujarFila = (celdas, { fuente, fondo, colorTexto }) => {
      const alto = medirFila(celdas, fuente);
      const y = doc.y;
      let x = this.izquierda;
      if (fondo) doc.rect(x, y, this.anchoUtil, alto).fill(fondo);
      doc.font(fuente).fontSize(tamano).fillColor(colorTexto);
      celdas.forEach((celda, i) => {
        doc.text(celda, x + relleno, y + relleno, { width: anchos[i] - relleno * 2, align: columnas[i].alinear || 'left' });
        x += anchos[i];
      });
      doc.moveTo(this.izquierda, y + alto).lineTo(this.izquierda + this.anchoUtil, y + alto)
        .lineWidth(0.4).strokeColor(COLOR.borde).stroke();
      doc.y = y + alto;
    };

    const encabezado = columnas.map((c) => textoSeguro(c.titulo));
    const dibujarEncabezado = () => dibujarFila(encabezado, { fuente: 'Helvetica-Bold', fondo: COLOR.primario, colorTexto: '#FFFFFF' });

    // El encabezado nunca queda solo al final de una página.
    this.asegurarEspacio(medirFila(encabezado, 'Helvetica-Bold') + 24);
    dibujarEncabezado();

    if (filas.length === 0) {
      dibujarFila([textoSeguro(vacio), ...columnas.slice(1).map(() => '')], { fuente: 'Helvetica-Oblique', colorTexto: COLOR.suave });
    }

    filas.forEach((filaOriginal, indice) => {
      const celdas = filaOriginal.map((c) => textoSeguro(c ?? '—'));
      const fuente = resaltar.includes(indice) ? 'Helvetica-Bold' : 'Helvetica';
      if (doc.y + medirFila(celdas, fuente) > this.limiteInferior) {
        doc.addPage();
        dibujarEncabezado();
      }
      dibujarFila(celdas, { fuente, fondo: indice % 2 === 1 ? COLOR.zebra : null, colorTexto: COLOR.texto });
    });

    doc.x = this.izquierda;
    doc.moveDown(0.4);
  }

  /** Recuadro de color con un mensaje (estado de pago, avisos). */
  recuadro(texto, { fondo, borde, color = COLOR.texto, fuente = 'Helvetica-Bold', tamano = 10 }) {
    const doc = this.#doc;
    const limpio = textoSeguro(texto);
    doc.font(fuente).fontSize(tamano);
    const alto = doc.heightOfString(limpio, { width: this.anchoUtil - 20 }) + 16;
    this.asegurarEspacio(alto + 6);
    const y = doc.y;
    doc.roundedRect(this.izquierda, y, this.anchoUtil, alto, 4).fillAndStroke(fondo, borde);
    doc.fillColor(color).text(limpio, this.izquierda + 10, y + 8, { width: this.anchoUtil - 20 });
    doc.x = this.izquierda;
    doc.y = y + alto + 6;
  }

  /** Alto que ocupará un párrafo (para decidir saltos de página antes de dibujar). */
  medirParrafo(texto, { tamano = 9.5, fuente = 'Helvetica' } = {}) {
    return this.#doc.font(fuente).fontSize(tamano).heightOfString(textoSeguro(texto), { width: this.anchoUtil });
  }

  #partesBloqueIA({ texto, generadoPorIA, modelo }) {
    const etiqueta = generadoPorIA
      ? `SUGERIDO POR IA (Groq · ${modelo}). Borrador para revisión humana: no se envía al cliente sin aprobación de un funcionario.`
      : 'TEXTO FIJO DEL SISTEMA (no fue generado por IA).';
    const anchoInterno = this.anchoUtil - 20;
    const etiquetaSegura = textoSeguro(etiqueta);
    const cuerpo = textoSeguro(texto);
    const altoEtiqueta = this.#doc.font('Helvetica-Bold').fontSize(8).heightOfString(etiquetaSegura, { width: anchoInterno });
    const altoCuerpo = this.#doc.font('Helvetica').fontSize(9.5).heightOfString(cuerpo, { width: anchoInterno, lineGap: 1.5 });
    return { etiquetaSegura, cuerpo, anchoInterno, altoEtiqueta, alto: altoEtiqueta + altoCuerpo + 24 };
  }

  medirBloqueIA(resultadoIA) {
    return this.#partesBloqueIA(resultadoIA).alto + 6;
  }

  /**
   * Bloque del texto de IA, siempre etiquetado: "Sugerido por IA" (borrador para revisión
   * humana) o "Texto fijo del sistema" cuando la IA no respondió.
   */
  bloqueIA(resultadoIA) {
    const doc = this.#doc;
    const { generadoPorIA } = resultadoIA;
    const { etiquetaSegura, cuerpo, anchoInterno, altoEtiqueta, alto } = this.#partesBloqueIA(resultadoIA);
    this.asegurarEspacio(alto + 6);

    const y = doc.y;
    doc.roundedRect(this.izquierda, y, this.anchoUtil, alto, 4)
      .fillAndStroke(generadoPorIA ? COLOR.iaFondo : COLOR.fijoFondo, generadoPorIA ? COLOR.iaBorde : COLOR.fijoBorde);
    doc.font('Helvetica-Bold').fontSize(8).fillColor(generadoPorIA ? '#8A5A00' : COLOR.suave)
      .text(etiquetaSegura, this.izquierda + 10, y + 8, { width: anchoInterno });
    doc.font('Helvetica').fontSize(9.5).fillColor(COLOR.texto)
      .text(cuerpo, this.izquierda + 10, y + 14 + altoEtiqueta, { width: anchoInterno, lineGap: 1.5 });
    doc.x = this.izquierda;
    doc.y = y + alto + 6;
  }
}

module.exports = { ReporteBase, COLOR };
