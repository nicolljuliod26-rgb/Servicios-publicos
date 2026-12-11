const ConsumoService = require('../services/ConsumoService');

/** Arma la respuesta del consumo incluyendo qué trajo Open-Meteo (o el aviso si falló). */
function respuestaConClima({ consumo, datoClima, climaConsultado }) {
  const json = consumo.toJSON();
  if (!climaConsultado) return json;
  return {
    ...json,
    apiExterna: datoClima
      ? {
          fuente: datoClima.fuente,
          ciudad: datoClima.ciudad,
          latitud: datoClima.latitud,
          longitud: datoClima.longitud,
          desde: datoClima.desde,
          hasta: datoClima.hasta,
          temperaturaPromedio: datoClima.temperaturaPromedio,
          precipitacionTotal: datoClima.precipitacionTotal,
        }
      : null,
    aviso: datoClima ? null : 'No se pudo consultar el clima (Open-Meteo). El consumo se registró sin ese dato.',
  };
}

class ConsumoController {
  #servicio;

  constructor(servicio = new ConsumoService()) {
    this.#servicio = servicio;
  }

  listarPorServicio = async (req, res, next) => {
    try {
      res.json(await this.#servicio.listarPorServicio(req.params.servicioId));
    } catch (error) {
      next(error);
    }
  };

  registrar = async (req, res, next) => {
    try {
      const resultado = await this.#servicio.registrar(req.body ?? {});
      res.status(201).json(respuestaConClima(resultado));
    } catch (error) {
      next(error);
    }
  };

  actualizar = async (req, res, next) => {
    try {
      const resultado = await this.#servicio.actualizar(req.params.id, req.body ?? {});
      res.json(respuestaConClima(resultado));
    } catch (error) {
      next(error);
    }
  };

  eliminar = async (req, res, next) => {
    try {
      await this.#servicio.eliminar(req.params.id);
      res.json({ mensaje: 'Consumo eliminado' });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = ConsumoController;
