const AppError = require('../errors/AppError');

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const REGEX_CODIGO = /^[a-f0-9]{64}$/;

function validarCorreo(valor, campo = 'correo') {
  if (typeof valor !== 'string' || !REGEX_CORREO.test(valor.trim())) {
    throw AppError.solicitudInvalida('El correo no tiene un formato válido', campo);
  }
  if (valor.trim().length > 150) {
    throw AppError.solicitudInvalida('El correo supera 150 caracteres', campo);
  }
  return valor.trim().toLowerCase();
}

function validarTexto(valor, campo, { max, requerido = true } = {}) {
  if (valor === undefined || valor === null || String(valor).trim() === '') {
    if (requerido) throw AppError.solicitudInvalida(`El campo ${campo} es obligatorio`, campo);
    return null;
  }
  if (typeof valor !== 'string') {
    throw AppError.solicitudInvalida(`El campo ${campo} debe ser texto`, campo);
  }
  const limpio = valor.trim();
  if (max && limpio.length > max) {
    throw AppError.solicitudInvalida(`El campo ${campo} supera ${max} caracteres`, campo);
  }
  return limpio;
}

/** El código de un solo uso son 32 bytes aleatorios en hexadecimal. */
function validarCodigoUnico(valor) {
  if (typeof valor !== 'string' || valor.trim() === '') {
    throw AppError.solicitudInvalida('El campo codigo es obligatorio', 'codigo');
  }
  if (!REGEX_CODIGO.test(valor.trim())) {
    throw AppError.solicitudInvalida('El código no tiene un formato válido', 'codigo');
  }
  return valor.trim();
}

function validarIdPositivo(valor, campo = 'id') {
  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero <= 0) {
    throw AppError.solicitudInvalida(`El campo ${campo} debe ser un entero positivo`, campo);
  }
  return numero;
}

module.exports = { validarCorreo, validarTexto, validarCodigoUnico, validarIdPositivo };
