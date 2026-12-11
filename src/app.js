const express = require('express');
const cors = require('cors');
const config = require('./config/env');
const reportesRoutes = require('./routes/reportes.routes');
const { rutaNoEncontrada, manejadorErrores } = require('./middleware/manejadorErrores');

const app = express();

app.disable('x-powered-by');
app.use(cors({
  origin: config.corsOrigenes.includes('*') ? '*' : config.corsOrigenes,
  // El frontend necesita leer el nombre del archivo del encabezado.
  exposedHeaders: ['Content-Disposition'],
}));
app.use(express.json({ limit: '20kb' }));

app.get('/', (req, res) => {
  res.json({
    servicio: 'srv-reportes',
    estado: 'activo',
    descripcion: 'Reportes PDF (pdfkit) y textos de IA generativa (Groq)',
    iaConfigurada: config.ia.llave.length > 0, // solo indica si existe, nunca la llave
    fecha: new Date().toISOString(),
  });
});

app.use('/api/reportes', reportesRoutes);

app.use(rutaNoEncontrada);
app.use(manejadorErrores);

module.exports = app;
