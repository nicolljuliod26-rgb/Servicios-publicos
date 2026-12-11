const PqrsService = require('../services/PqrsService');

class PqrsController {
  #servicio;

  constructor(servicio = new PqrsService()) {
    this.#servicio = servicio;
  }

  // GET /api/pqrs?estado=abierta|respondida
  listar = async (req, res, next) => {
    try {
      res.json(await this.#servicio.listar(req.query.estado));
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
      res.status(201).json(await this.#servicio.crear(req.body ?? {}, req.usuario.id));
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

  responder = async (req, res, next) => {
    try {
      res.json(await this.#servicio.responder(req.params.id, req.body ?? {}, req.usuario.correo));
    } catch (error) {
      next(error);
    }
  };

  eliminar = async (req, res, next) => {
    try {
      await this.#servicio.eliminar(req.params.id);
      res.json({ mensaje: 'PQRS eliminada' });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = PqrsController;
