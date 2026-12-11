// Carga y valida las variables de entorno una sola vez.
// En local se leen de .env (process.loadEnvFile existe desde Node 20.12);
// en producción vienen del panel de la plataforma.
try {
  process.loadEnvFile();
} catch {
  // Sin archivo .env: se usan las variables del sistema.
}

function requerida(nombre) {
  const valor = process.env[nombre];
  if (valor === undefined || valor.trim() === '') {
    throw new Error(`Falta la variable de entorno ${nombre}. Revise .env.example.`);
  }
  return valor.trim();
}

function entero(nombre, porDefecto) {
  const valor = Number.parseInt(process.env[nombre] ?? '', 10);
  return Number.isInteger(valor) && valor > 0 ? valor : porDefecto;
}

const sinBarraFinal = (url) => url.replace(/\/+$/, '');

const config = Object.freeze({
  puerto: entero('PORT', 3000),
  corsOrigenes: (process.env.CORS_ORIGENES || '*').split(',').map((o) => o.trim()),
  db: Object.freeze({
    host: requerida('DB_HOST'),
    puerto: entero('DB_PORT', 5432),
    nombre: process.env.DB_NAME || 'postgres',
    usuario: requerida('DB_USER'),
    clave: requerida('DB_PASSWORD'),
    ssl: process.env.DB_SSL !== 'false',
    prepare: process.env.DB_PREPARE !== 'false',
  }),
  jwtSecreto: requerida('JWT_SECRET'),
  clima: Object.freeze({
    urlBase: sinBarraFinal(requerida('CLIMA_API_URL')),
    urlGeocodificacion: sinBarraFinal(requerida('GEOCODING_API_URL')),
    pais: (process.env.CLIMA_PAIS || '').trim(),
    timeoutMs: entero('CLIMA_TIMEOUT_MS', 6000),
    umbralFallos: entero('CIRCUITO_UMBRAL_FALLOS', 3),
    esperaMs: entero('CIRCUITO_ESPERA_MS', 30000),
  }),
});

module.exports = config;
