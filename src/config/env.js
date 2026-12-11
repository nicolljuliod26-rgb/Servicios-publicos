// Carga y valida las variables de entorno una sola vez.
// En local se leen de .env (process.loadEnvFile existe desde Node 20.12);
// en producción vienen del panel de la plataforma y no hay archivo .env.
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

const config = Object.freeze({
  puerto: entero('PORT', 3001),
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
  google: Object.freeze({
    clientId: requerida('GOOGLE_CLIENT_ID'),
    clientSecret: requerida('GOOGLE_CLIENT_SECRET'),
    redirectUri: requerida('GOOGLE_REDIRECT_URI'),
  }),
  appRedirectUrl: requerida('APP_REDIRECT_URL'),
  jwt: Object.freeze({
    secreto: requerida('JWT_SECRET'),
    expira: process.env.JWT_EXPIRA || '2h',
  }),
  // El enunciado exige que el código venza en máximo 5 minutos.
  codigoExpiraMinutos: Math.min(entero('CODIGO_EXPIRA_MINUTOS', 5), 5),
  stateExpiraMinutos: entero('STATE_EXPIRA_MINUTOS', 10),
});

module.exports = config;
