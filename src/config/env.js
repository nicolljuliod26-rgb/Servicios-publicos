// Carga y valida las variables de entorno una sola vez (process.loadEnvFile: Node 20.12+).
try {
  process.loadEnvFile();
} catch {
  // Sin archivo .env: se usan las variables del sistema (panel de la plataforma).
}

function requerida(nombre) {
  const valor = process.env[nombre];
  if (valor === undefined || valor.trim() === '') {
    throw new Error(`Falta la variable de entorno ${nombre}. Revise .env.example.`);
  }
  return valor.trim();
}

function entero(nombre, porDefecto, minimo = 1) {
  const valor = Number.parseInt(process.env[nombre] ?? '', 10);
  return Number.isInteger(valor) && valor >= minimo ? valor : porDefecto;
}

const sinBarraFinal = (url) => url.replace(/\/+$/, '');

const config = Object.freeze({
  puerto: entero('PORT', 3002),
  corsOrigenes: (process.env.CORS_ORIGENES || '*').split(',').map((o) => o.trim()),
  zonaHoraria: process.env.ZONA_HORARIA || 'America/Bogota',
  jwtSecreto: requerida('JWT_SECRET'),
  servicios: Object.freeze({
    url: sinBarraFinal(requerida('SERVICIOS_API_URL')),
    timeoutMs: entero('SERVICIOS_TIMEOUT_MS', 20000),
  }),
  ia: Object.freeze({
    // Opcional a propósito: sin llave el servicio funciona y usa un texto fijo.
    llave: (process.env.IA_API_KEY || '').trim(),
    url: sinBarraFinal(process.env.IA_API_URL || 'https://api.groq.com/openai/v1'),
    modelo: process.env.IA_MODELO || 'llama-3.3-70b-versatile',
    timeoutMs: entero('IA_TIMEOUT_MS', 20000),
    reintentos: entero('IA_REINTENTOS', 1, 0),
    maxPqrs: entero('IA_MAX_PQRS', 8),
  }),
});

module.exports = config;
