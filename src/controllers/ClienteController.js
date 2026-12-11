const ClienteService = require('../services/ClienteService');

/** Controlador HTTP de clientes: sin SQL ni reglas de negocio. */
class ClienteController {
  #servicio;

  constructor(servicio = new ClienteService()) {
    this.#servicio = servicio;
  }

  listar = async (req, res, next) => {
    try {
      res.json(await this.#servicio.listar());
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
      const cliente = await this.#servicio.crear(req.body ?? {}, req.usuario.id);
      res.status(201).json(cliente);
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
      res.json({ mensaje: 'Cliente eliminado (borrado lógico)' });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = ClienteController;
