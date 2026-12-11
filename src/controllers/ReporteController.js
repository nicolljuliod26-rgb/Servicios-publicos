const ReporteFacade = require('../services/ReporteFacade');

/** Envía el PDF ya terminado con los encabezados de descarga. */
function enviarPdf(res, { buffer, nombreArchivo }) {
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="${nombreArchivo}"`,
    'Content-Length': buffer.length,
    'Cache-Control': 'no-store',
  });
  res.status(200).send(buffer);
}

class ReporteController {
  #fachada;

  constructor(fachada = new ReporteFacade()) {
    this.#fachada = fachada;
  }

  #sesion(req) {
    return { token: req.token, correo: req.usuario.correo };
  }

  factura = async (req, res, next) => {
    try {
      enviarPdf(res, await this.#fachada.generarReporteFactura(req.params.facturaId, this.#sesion(req)));
    } catch (error) {
      next(error);
    }
  };

  consumos = async (req, res, next) => {
    try {
      enviarPdf(res, await this.#fachada.generarReporteConsumos(req.params.clienteId, this.#sesion(req)));
    } catch (error) {
      next(error);
    }
  };

  pqrs = async (req, res, next) => {
    try {
      enviarPdf(res, await this.#fachada.generarReportePqrs(this.#sesion(req)));
    } catch (error) {
      next(error);
    }
  };
}

module.exports = ReporteController;
