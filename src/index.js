const config = require('./config/env');
const app = require('./app');
const BaseDatos = require('./config/baseDatos');

async function iniciar() {
  try {
    await BaseDatos.obtenerInstancia().probarConexion();
    console.info('[db] Conexión con PostgreSQL (esquema authentication) correcta');
  } catch (error) {
    // El servicio arranca igual; las rutas que usan la base responderán 503.
    console.error('[db] No se pudo conectar a la base de datos:', error.message);
  }

  app.listen(config.puerto, () => {
    console.info(`[srv-autenticacion] Escuchando en el puerto ${config.puerto}`);
  });
}

process.on('unhandledRejection', (motivo) => {
  console.error('[proceso] Promesa rechazada sin manejar:', motivo);
});

iniciar();
