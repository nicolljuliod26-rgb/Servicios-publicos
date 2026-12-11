const AppError = require('../errors/AppError');

// Errores de red/conexión de la librería postgres o de Node.
const ERRORES_CONEXION = new Set(['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'CONNECT_TIMEOUT', 'CONNECTION_CLOSED', 'CONNECTION_ENDED', 'EAI_AGAIN']);

/** Ruta inexistente -> 404 */
function rutaNoEncontrada(req, res, next) {
  next(AppError.noEncontrado(`La ruta ${req.method} ${req.originalUrl} no existe`));
}

/**
 * Manejador centralizado: traduce cualquier error a un código HTTP.
 * El cliente nunca recibe la traza ni el SQL; el detalle queda en el log del servidor.
 */
// eslint-disable-next-line no-unused-vars
function manejadorErrores(error, req, res, next) {
  if (error instanceof AppError) {
    if (error.status >= 500) console.error(`[error] ${req.method} ${req.originalUrl}:`, error.message);
    const cuerpo = { error: error.message };
    if (error.campo) cuerpo.campo = error.campo;
    return res.status(error.status).json(cuerpo);
  }

  // JSON mal formado en el cuerpo de la petición
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido' });
  }

  if (ERRORES_CONEXION.has(error.code)) {
    console.error(`[error] Base de datos no disponible (${error.code}):`, error.message);
    return res.status(503).json({ error: 'La base de datos no está disponible en este momento' });
  }

  if (error.code === '23505') {
    return res.status(409).json({ error: 'Ya existe un registro con esos datos' });
  }

  console.error(`[error] ${req.method} ${req.originalUrl}:`, error);
  return res.status(500).json({ error: 'Error interno del servidor' });
}

module.exports = { rutaNoEncontrada, manejadorErrores };
