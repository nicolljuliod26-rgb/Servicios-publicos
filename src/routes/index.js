const { Router } = require('express');
const verificarToken = require('../middleware/verificarToken');
const ClienteController = require('../controllers/ClienteController');
const ServicioContratadoController = require('../controllers/ServicioContratadoController');
const ConsumoController = require('../controllers/ConsumoController');
const FacturaController = require('../controllers/FacturaController');
const PqrsController = require('../controllers/PqrsController');

const router = Router();

// Todas las rutas de este servicio exigen un JWT válido.
router.use(verificarToken);

// ---------- Clientes ----------
const clientes = new ClienteController();
router.get('/clientes', clientes.listar);
router.get('/clientes/:id', clientes.obtener);
router.post('/clientes', clientes.crear);
router.put('/clientes/:id', clientes.actualizar);
router.delete('/clientes/:id', clientes.eliminar);

// ---------- Servicios contratados ----------
const servicios = new ServicioContratadoController();
router.get('/servicios', servicios.listar);
router.get('/servicios/cliente/:clienteId', servicios.listarPorCliente);
router.get('/servicios/:id', servicios.obtener);
router.post('/servicios', servicios.crear);
router.put('/servicios/:id', servicios.actualizar);
router.delete('/servicios/:id', servicios.eliminar);

// ---------- Consumos ----------
const consumos = new ConsumoController();
router.get('/consumos/servicio/:servicioId', consumos.listarPorServicio);
router.post('/consumos', consumos.registrar);
router.put('/consumos/:id', consumos.actualizar);
router.delete('/consumos/:id', consumos.eliminar);

// ---------- Facturas ----------
const facturas = new FacturaController();
router.get('/facturas/cliente/:clienteId', facturas.listarPorCliente);
router.get('/facturas/:id', facturas.obtener);
router.post('/facturas', facturas.crear);
router.put('/facturas/:id/pagar', facturas.pagar);

// ---------- PQRS ----------
const pqrs = new PqrsController();
router.get('/pqrs', pqrs.listar);
router.get('/pqrs/:id', pqrs.obtener);
router.post('/pqrs', pqrs.crear);
router.put('/pqrs/:id', pqrs.actualizar);
router.put('/pqrs/:id/responder', pqrs.responder);
router.delete('/pqrs/:id', pqrs.eliminar);

module.exports = router;
