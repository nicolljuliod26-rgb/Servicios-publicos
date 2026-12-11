const ServicioContratadoService = require('../services/ServicioContratadoService');

class ServicioContratadoController {
  #servicio;

  constructor(servicio = new ServicioContratadoService()) {
    this.#servicio = servicio;
  }

  listar = async (req, res, next) => {
    try {
      res.json(await this.#servicio.listar());
    } catch (error) {
      next(error);
    }
  };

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

  actualizar = async (req, res, next) => {
    try {
      res.json(await this.#servicio.actualizar(req.params.id, req.body ?? {}));
    } catch (error) {
      next(error);
    }
  };

  eliminar = async (req, res, next) => {
    try {
      await this.#servicio.eliminar(req.params.id);
      res.json({ mensaje: 'Servicio contratado eliminado' });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = ServicioContratadoController;
