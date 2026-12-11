// Las direcciones de los microservicios salen de variables de entorno (.env),
// nunca escritas a mano en el código.
const sinBarra = (url) => (url || '').replace(/\/+$/, '');

export const URLS = Object.freeze({
  auth: sinBarra(import.meta.env.VITE_AUTH_URL),
  servicios: sinBarra(import.meta.env.VITE_SERVICIOS_URL),
  reportes: sinBarra(import.meta.env.VITE_REPORTES_URL),
});

export const NOMBRES_SERVICIO = Object.freeze({
  auth: 'autenticación',
  servicios: 'servicios públicos',
  reportes: 'reportes',
});
