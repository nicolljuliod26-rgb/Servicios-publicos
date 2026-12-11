const config = require('../config/env');
const AppError = require('../errors/AppError');

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const formatoMoneda = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
const formatoNumero = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 });

// Caracteres extra que las fuentes estándar del PDF (codificación WinAnsi) sí pueden dibujar.
const EXTRA_WINANSI = new Set('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ');

/**
 * Deja el texto listo para las fuentes estándar del PDF: conserva tildes, ñ, ¿, ¡, °, ³
 * y quita lo que se vería como símbolos raros (emojis, espacios especiales, markdown).
 */
function textoSeguro(valor) {
  if (valor === null || valor === undefined) return '';
  return String(valor)
    .normalize('NFC')
    .replace(/[ -​  　]/g, ' ')
    .replace(/[‐-‒]/g, '-')
    .split('')
    .filter((c) => c === '\n' || (c.charCodeAt(0) >= 32 && c.charCodeAt(0) <= 0xff) || EXTRA_WINANSI.has(c))
    .join('');
}

const moneda = (valor) => formatoMoneda.format(Number(valor) || 0);
const numero = (valor) => (valor === null || valor === undefined ? '—' : formatoNumero.format(Number(valor)));

/** '2026-11' -> 'noviembre de 2026' */
function nombrePeriodo(periodo) {
  const [anio, mes] = String(periodo).split('-').map(Number);
  return MESES[mes - 1] ? `${MESES[mes - 1]} de ${anio}` : String(periodo);
}

/** '2026-11-30' -> '30/11/2026' (sin conversión de zona horaria) */
function fechaCorta(fecha) {
  if (!fecha) return '—';
  const texto = String(fecha);
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    const [a, m, d] = texto.split('-');
    return `${d}/${m}/${a}`;
  }
  return new Intl.DateTimeFormat('es-CO', { timeZone: config.zonaHoraria, day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(texto));
}

/** Fecha y hora de generación en la zona horaria de Colombia. */
function fechaHora(fecha = new Date()) {
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: config.zonaHoraria, day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(fecha);
}

function fechaArchivo(fecha = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: config.zonaHoraria }).format(fecha);
}

function validarId(valor, campo = 'id') {
  const n = /^\d+$/.test(String(valor)) ? Number(valor) : NaN;
  if (!Number.isInteger(n) || n <= 0 || n > 2147483647) {
    throw AppError.solicitudInvalida(`El campo ${campo} debe ser un entero positivo`, campo);
  }
  return n;
}

module.exports = { textoSeguro, moneda, numero, nombrePeriodo, fechaCorta, fechaHora, fechaArchivo, validarId };
