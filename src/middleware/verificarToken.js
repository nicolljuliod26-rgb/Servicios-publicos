const jwt = require('jsonwebtoken');
const config = require('../config/env');
const AppError = require('../errors/AppError');

/**
 * Este servicio NO emite tokens: solo verifica, con el JWT_SECRET compartido,
 * los que firmó srv-autenticacion. Responde 401 si falta, es falso o expiró.
 */
function verificarToken(req, res, next) {
  const encabezado = req.headers.authorization || '';
  const [esquema, token] = encabezado.split(' ');

  if (esquema !== 'Bearer' || !token) {
    return next(AppError.noAutorizado('Falta el token de sesión (Authorization: Bearer ...)'));
  }

  try {
    const datos = jwt.verify(token, config.jwtSecreto, { algorithms: ['HS256'] });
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
