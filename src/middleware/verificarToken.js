const AppError = require('../errors/AppError');
const TokenService = require('../services/TokenService');

const tokens = new TokenService();

/**
 * Middleware de autenticación: exige "Authorization: Bearer <jwt>".
 * Responde 401 si falta, si es falso (firma inválida) o si expiró.
 */
function verificarToken(req, res, next) {
  const encabezado = req.headers.authorization || '';
  const [esquema, token] = encabezado.split(' ');

  if (esquema !== 'Bearer' || !token) {
    return next(AppError.noAutorizado('Falta el token de sesión (Authorization: Bearer ...)'));
  }

  try {
    const datos = tokens.verificar(token);
    req.usuario = { id: Number(datos.sub), correo: datos.correo, nombre: datos.nombre };
    return next();
  } catch (error) {
    const mensaje = error.name === 'TokenExpiredError'
      ? 'La sesión expiró. Inicie sesión de nuevo.'
      : 'El token de sesión no es válido';
    return next(AppError.noAutorizado(mensaje));
  }
}

module.exports = verificarToken;
