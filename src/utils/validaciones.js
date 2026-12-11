const AppError = require('../errors/AppError');

const TIPOS_SERVICIO = Object.freeze(['Acueducto', 'Energía', 'Gas']);
const TIPOS_PQRS = Object.freeze(['Petición', 'Queja', 'Reclamo', 'Sugerencia']);

/** Quita tildes y pasa a minúsculas para comparar ("energia" == "Energía"). */
const normalizar = (texto) => String(texto).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

const falta = (valor) => valor === undefined || valor === null || (typeof valor === 'string' && valor.trim() === '');

function validarId(valor, campo = 'id') {
  const numero = typeof valor === 'string' && /^\d+$/.test(valor.trim()) ? Number(valor) : valor;
  if (!Number.isInteger(numero) || numero <= 0 || numero > 2147483647) {
    throw AppError.solicitudInvalida(`El campo ${campo} debe ser un entero positivo`, campo);
  }
  return numero;
}

/**
 * Valida un texto: obligatorio (si aplica), mínimo y máximo de caracteres.
 * `max` debe coincidir con el tamaño de la columna en la base de datos.
 * Con `conservarSaltos` se mantienen los saltos de línea (textos largos).
 */
function validarTexto(valor, campo, { max, min = 1, requerido = true, conservarSaltos = false } = {}) {
  if (falta(valor)) {
    if (requerido) throw AppError.solicitudInvalida(`El campo ${campo} es obligatorio`, campo);
    return null;
  }
  if (typeof valor !== 'string') {
    throw AppError.solicitudInvalida(`El campo ${campo} debe ser texto`, campo);
  }
  const limpio = conservarSaltos ? valor.trim() : valor.trim().replace(/\s+/g, ' ');
  if (limpio.length < min) {
    throw AppError.solicitudInvalida(`El campo ${campo} debe tener al menos ${min} caracteres`, campo);
  }
  if (max && limpio.length > max) {
    throw AppError.solicitudInvalida(`El campo ${campo} supera el máximo de ${max} caracteres`, campo);
  }
  return limpio;
}

function validarEnLista(valor, campo, lista) {
  if (falta(valor)) throw AppError.solicitudInvalida(`El campo ${campo} es obligatorio`, campo);
  const encontrado = lista.find((opcion) => normalizar(opcion) === normalizar(valor));
  if (!encontrado) {
    throw AppError.solicitudInvalida(`El campo ${campo} debe ser uno de: ${lista.join(', ')}`, campo);
  }
  return encontrado;
}

function validarNumeroPositivo(valor, campo, { max = 9999999999 } = {}) {
  if (falta(valor)) throw AppError.solicitudInvalida(`El campo ${campo} es obligatorio`, campo);
  const numero = typeof valor === 'string' ? Number(valor.replace(',', '.')) : valor;
  if (typeof numero !== 'number' || !Number.isFinite(numero) || numero <= 0) {
    throw AppError.solicitudInvalida(`El campo ${campo} debe ser un número positivo`, campo);
  }
  if (numero > max) {
    throw AppError.solicitudInvalida(`El campo ${campo} no puede ser mayor que ${max}`, campo);
  }
  return Math.round(numero * 100) / 100;
}

/** Fecha de hoy en Colombia en formato AAAA-MM-DD. */
function hoyColombia() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
}

function validarFecha(valor, campo, { noFutura = true } = {}) {
  if (falta(valor)) throw AppError.solicitudInvalida(`El campo ${campo} es obligatorio`, campo);
  const texto = String(valor).trim().slice(0, 10);
  const fecha = new Date(`${texto}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto) || Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== texto) {
    throw AppError.solicitudInvalida(`El campo ${campo} debe ser una fecha válida (AAAA-MM-DD)`, campo);
  }
  if (noFutura && texto > hoyColombia()) {
    throw AppError.solicitudInvalida(`El campo ${campo} no puede ser una fecha futura`, campo);
  }
  if (texto < '2000-01-01') {
    throw AppError.solicitudInvalida(`El campo ${campo} es demasiado antigua`, campo);
  }
  return texto;
}

function validarEstadoBinario(valor, campo = 'estado') {
  const numero = Number(valor);
  if (numero !== 0 && numero !== 1) {
    throw AppError.solicitudInvalida(`El campo ${campo} debe ser 1 (activo) o 0 (inactivo)`, campo);
  }
  return numero;
}

/** Suma días a una fecha 'AAAA-MM-DD' y devuelve otra 'AAAA-MM-DD'. */
function sumarDias(fechaTexto, dias) {
  const fecha = new Date(`${fechaTexto}T00:00:00Z`);
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

module.exports = {
  TIPOS_SERVICIO,
  TIPOS_PQRS,
  validarId,
  validarTexto,
  validarEnLista,
  validarNumeroPositivo,
  validarFecha,
  validarEstadoBinario,
  hoyColombia,
  sumarDias,
};
