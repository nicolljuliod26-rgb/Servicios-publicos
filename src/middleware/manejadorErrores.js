const AppError = require('../errors/AppError');

const ERRORES_CONEXION = new Set(['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'CONNECT_TIMEOUT', 'CONNECTION_CLOSED', 'CONNECTION_ENDED', 'EAI_AGAIN']);

/** Ruta inexistente -> 404 */
function rutaNoEncontrada(req, res, next) {
  next(AppError.noEncontrado(`La ruta ${req.method} ${req.originalUrl} no existe`));
}

/** Traduce los códigos de error de PostgreSQL a respuestas HTTP sin exponer el SQL. */
function traducirErrorPostgres(error) {
  switch (error.code) {
    case '23505': // unique_violation
      return [409, 'Ya existe un registro con esos datos'];
    case '23503': // foreign_key_violation
      return String(error.detail || '').includes('is still referenced')
        ? [409, 'El registro está relacionado con otros datos y no se puede eliminar']
        : [400, 'Se hace referencia a un registro que no existe'];
    case '23514': // check_violation
    case '23502': // not_null_violation
      return [400, 'Los datos no cumplen las reglas de la base de datos'];
    case '22001': // string_data_right_truncation
      return [400, 'Un texto supera el tamaño permitido'];
    case '22P02': // invalid_text_representation
    case '22003': // numeric_value_out_of_range
    case '22007': // invalid_datetime_format
    case '22008': // datetime_field_overflow
      return [400, 'Hay un dato con formato inválido'];
    default:
      return null;
  }
}

/**
 * Manejador centralizado: traduce cualquier error a un código HTTP.
 * El cliente nunca recibe la traza, el SQL ni datos internos; el detalle se registra aquí.
 */
// eslint-disable-next-line no-unused-vars
function manejadorErrores(error, req, res, next) {
  if (error instanceof AppError) {
    if (error.status >= 500) console.error(`[error] ${req.method} ${req.originalUrl}:`, error.message);
    const cuerpo = { error: error.message };
    if (error.campo) cuerpo.campo = error.campo;
    return res.status(error.status).json(cuerpo);
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido' });
  }

  if (ERRORES_CONEXION.has(error.code)) {
    console.error(`[error] Base de datos no disponible (${error.code}):`, error.message);
    return res.status(503).json({ error: 'La base de datos no está disponible en este momento' });
  }

  const traducido = traducirErrorPostgres(error);
  if (traducido) {
    console.warn(`[db] ${req.method} ${req.originalUrl} -> ${error.code}: ${error.message}`);
    return res.status(traducido[0]).json({ error: traducido[1] });
  }

  console.error(`[error] ${req.method} ${req.originalUrl}:`, error);
  return res.status(500).json({ error: 'Error interno del servidor' });
}

module.exports = { rutaNoEncontrada, manejadorErrores };
