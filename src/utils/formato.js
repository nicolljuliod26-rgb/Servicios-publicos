const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const fmtMoneda = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
const fmtNumero = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 });

export const moneda = (v) => fmtMoneda.format(Number(v) || 0);
export const numero = (v) => (v === null || v === undefined ? '—' : fmtNumero.format(Number(v)));

export function periodo(texto) {
  const [anio, mes] = String(texto || '').split('-').map(Number);
  return MESES[mes - 1] ? `${MESES[mes - 1]} ${anio}` : texto;
}

/** 'AAAA-MM-DD' o una fecha ISO -> dd/mm/aaaa */
export function fecha(valor) {
  if (!valor) return '—';
  const texto = String(valor);
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) return texto.split('-').reverse().join('/');
  return new Date(texto).toLocaleDateString('es-CO', { timeZone: 'America/Bogota' });
}

export function hoy() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
}

export const radicado = (id) => `PQRS-${String(id).padStart(6, '0')}`;
export const numeroFactura = (id) => `FAC-${String(id).padStart(6, '0')}`;
