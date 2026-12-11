const express = require('express');
const cors = require('cors');
const config = require('./config/env');
const rutas = require('./routes');
const { rutaNoEncontrada, manejadorErrores } = require('./middleware/manejadorErrores');

const app = express();

app.disable('x-powered-by');
app.use(cors({ origin: config.corsOrigenes.includes('*') ? '*' : config.corsOrigenes }));
app.use(express.json({ limit: '100kb' }));

// Confirma que el servicio está activo (no exige token).
app.get('/', (req, res) => {
  res.json({
    servicio: 'srv-servicios',
    estado: 'activo',
    descripcion: 'Clientes, servicios contratados, consumos, facturas y PQRS',
    fecha: new Date().toISOString(),
  });
});

app.use('/api', rutas);

app.use(rutaNoEncontrada);
app.use(manejadorErrores);

module.exports = app;
