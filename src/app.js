const express = require('express');
const cors = require('cors');
const config = require('./config/env');
const authRoutes = require('./routes/auth.routes');
const { rutaNoEncontrada, manejadorErrores } = require('./middleware/manejadorErrores');

const app = express();

app.disable('x-powered-by');
app.use(cors({ origin: config.corsOrigenes.includes('*') ? '*' : config.corsOrigenes }));
app.use(express.json({ limit: '50kb' }));

// Confirma que el servicio está activo.
app.get('/', (req, res) => {
  res.json({
    servicio: 'srv-autenticacion',
    estado: 'activo',
    descripcion: 'Inicio de sesión con Google (OAuth 2.0) y emisión del JWT',
    fecha: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);

app.use(rutaNoEncontrada);
app.use(manejadorErrores);

module.exports = app;
