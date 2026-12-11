const FacturaService = require('../services/FacturaService');

class FacturaController {
  #servicio;

  constructor(servicio = new FacturaService()) {
    this.#servicio = servicio;
  }

  listarPorCliente = async (req, res, next) => {
    try {
      res.json(await this.#servicio.listarPorCliente(req.params.clienteId));
    } catch (error) {
      next(error);
    }
  };

  obtener = async (req, res, next) => {
    try {
      res.json(await this.#servicio.obtener(req.params.id));
    } catch (error) {
      next(error);
    }
  };

  crear = async (req, res, next) => {
    try {
      res.status(201).json(await this.#servicio.crear(req.body ?? {}));
    } catch (error) {
      next(error);
    }
  };

  pagar = async (req, res, next) => {
    try {
      res.json(await this.#servicio.pagar(req.params.id));
    } catch (error) {
      next(error);
    }
  };
}

module.exports = FacturaController;
