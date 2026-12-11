const AppError = require('../errors/AppError');

function rutaNoEncontrada(req, res, next) {
  next(AppError.noEncontrado(`La ruta ${req.method} ${req.originalUrl} no existe`));
}

/**
 * Manejador centralizado. Si algo falla, la respuesta es JSON con el código
 * correcto: nunca se envía un PDF incompleto ni la traza del error.
 */
// eslint-disable-next-line no-unused-vars
function manejadorErrores(error, req, res, next) {
  if (res.headersSent) {
    console.error('[error] Falla después de iniciar la respuesta:', error);
    return res.end();
  }

  if (error instanceof AppError) {
    if (error.status >= 500) console.error(`[error] ${req.method} ${req.originalUrl}:`, error.message);
    const cuerpo = { error: error.message };
    if (error.campo) cuerpo.campo = error.campo;
    return res.status(error.status).json(cuerpo);
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido' });
  }

  console.error(`[error] ${req.method} ${req.originalUrl}:`, error);
  return res.status(500).json({ error: 'Error interno al generar el reporte' });
}

module.exports = { rutaNoEncontrada, manejadorErrores };
