const jwt = require('jsonwebtoken');
const config = require('../config/env');

/** Firma y verifica el JWT de sesión (HS256). Los otros dos servicios solo lo verifican. */
class TokenService {
  firmar(cuenta) {
    const token = jwt.sign(
      { correo: cuenta.correo, nombre: cuenta.nombre },
      config.jwt.secreto,
      { algorithm: 'HS256', expiresIn: config.jwt.expira, subject: String(cuenta.id) }
    );
    const { exp } = jwt.decode(token);
    return { token, expiraEn: new Date(exp * 1000).toISOString() };
  }

  verificar(token) {
    return jwt.verify(token, config.jwt.secreto, { algorithms: ['HS256'] });
  }
}

module.exports = TokenService;
