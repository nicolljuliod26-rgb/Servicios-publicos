const config = require('./config/env');
const app = require('./app');

if (!config.ia.llave) {
  console.warn('[ia] IA_API_KEY no está configurada: los PDF usarán un texto fijo en lugar del texto de IA.');
}

app.listen(config.puerto, () => {
  console.info(`[srv-reportes] Escuchando en el puerto ${config.puerto}`);
  console.info(`[srv-reportes] Datos desde ${config.servicios.url}`);
});

process.on('unhandledRejection', (motivo) => {
  console.error('[proceso] Promesa rechazada sin manejar:', motivo);
});
