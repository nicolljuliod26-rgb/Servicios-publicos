const { ReporteBase } = require('./ReporteBase');
const { fechaCorta } = require('../utils/formato');

const radicado = (id) => `PQRS-${String(id).padStart(6, '0')}`;

class ReportePqrs extends ReporteBase {
  constructor() {
    super('Reporte de PQRS');
  }

  /**
   * @param {object} datos { pqrs: [...], borradores: Map<id, { texto, generadoPorIA, modelo }> }
   */
  dibujarCuerpo({ pqrs, borradores }) {
    const abiertas = pqrs.filter((p) => p.estado === 'abierta');

    const porTipo = ['Petición', 'Queja', 'Reclamo', 'Sugerencia']
      .map((tipo) => `${tipo}: ${pqrs.filter((p) => p.tipo === tipo).length}`)
      .join(' · ');

    this.seccion('Resumen');
    this.pares([
      ['Total de PQRS', String(pqrs.length)],
      ['Abiertas', String(abiertas.length)],
      ['Respondidas', String(pqrs.length - abiertas.length)],
      ['Por tipo', porTipo],
    ]);

    this.seccion('Listado de PQRS');
    this.tabla(
      [
        { titulo: 'Radicado', ancho: 0.15 },
        { titulo: 'Fecha', ancho: 0.12 },
        { titulo: 'Cliente', ancho: 0.21 },
        { titulo: 'Tipo', ancho: 0.12 },
        { titulo: 'Asunto', ancho: 0.27 },
        { titulo: 'Estado', ancho: 0.13 },
      ],
      pqrs.map((p) => [radicado(p.id), fechaCorta(p.fechaCreacion), p.clienteNombre, p.tipo, p.asunto, p.estado === 'abierta' ? 'Abierta' : 'Respondida']),
      { vacio: 'Sin registros' }
    );

    this.seccion('Borradores de respuesta para PQRS abiertas');
    if (abiertas.length === 0) {
      this.parrafo('Sin registros: no hay PQRS abiertas.', { fuente: 'Helvetica-Oblique' });
      return;
    }
    this.parrafo('Los borradores no cambian el estado de la PQRS: sigue "abierta" hasta que un funcionario registre la respuesta definitiva.', { tamano: 8.5, fuente: 'Helvetica-Oblique' });

    for (const p of abiertas) {
      // Encabezado, descripción y borrador van juntos: si no caben, empiezan en otra página.
      const altoGrupo = 40
        + this.medirParrafo(`Asunto: ${p.asunto}`, { tamano: 9, fuente: 'Helvetica-Bold' })
        + this.medirParrafo(`Descripción del usuario: ${p.descripcion}`, { tamano: 9 })
        + this.medirBloqueIA(borradores.get(p.id));
      this.asegurarEspacio(Math.min(altoGrupo, this.limiteInferior - this.doc.page.margins.top));
      this.subtitulo(`${radicado(p.id)} · ${p.tipo} · ${p.clienteNombre}`);
      this.parrafo(`Asunto: ${p.asunto}`, { tamano: 9, fuente: 'Helvetica-Bold' });
      this.parrafo(`Descripción del usuario: ${p.descripcion}`, { tamano: 9 });
      this.doc.moveDown(0.3);
      this.bloqueIA(borradores.get(p.id));
    }
  }
}

module.exports = ReportePqrs;
