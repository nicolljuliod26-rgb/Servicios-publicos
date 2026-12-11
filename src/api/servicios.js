import { peticion } from './http';

// Todas las llamadas al microservicio de servicios públicos (srv-servicios).
const s = (ruta, opciones) => peticion('servicios', `/api${ruta}`, opciones);

export const clientesApi = {
  listar: () => s('/clientes'),
  obtener: (id) => s(`/clientes/${id}`),
  crear: (datos) => s('/clientes', { metodo: 'POST', cuerpo: datos }),
  actualizar: (id, datos) => s(`/clientes/${id}`, { metodo: 'PUT', cuerpo: datos }),
  eliminar: (id) => s(`/clientes/${id}`, { metodo: 'DELETE' }),
};

export const serviciosApi = {
  listar: () => s('/servicios'),
  porCliente: (clienteId) => s(`/servicios/cliente/${clienteId}`),
  crear: (datos) => s('/servicios', { metodo: 'POST', cuerpo: datos }),
  actualizar: (id, datos) => s(`/servicios/${id}`, { metodo: 'PUT', cuerpo: datos }),
  eliminar: (id) => s(`/servicios/${id}`, { metodo: 'DELETE' }),
};

export const consumosApi = {
  porServicio: (servicioId) => s(`/consumos/servicio/${servicioId}`),
  registrar: (datos) => s('/consumos', { metodo: 'POST', cuerpo: datos }),
  actualizar: (id, datos) => s(`/consumos/${id}`, { metodo: 'PUT', cuerpo: datos }),
  eliminar: (id) => s(`/consumos/${id}`, { metodo: 'DELETE' }),
};

export const facturasApi = {
  porCliente: (clienteId) => s(`/facturas/cliente/${clienteId}`),
  generar: (consumoId) => s('/facturas', { metodo: 'POST', cuerpo: { consumoId } }),
  pagar: (id) => s(`/facturas/${id}/pagar`, { metodo: 'PUT' }),
};

export const pqrsApi = {
  listar: (estado) => s(`/pqrs${estado ? `?estado=${encodeURIComponent(estado)}` : ''}`),
  crear: (datos) => s('/pqrs', { metodo: 'POST', cuerpo: datos }),
  actualizar: (id, datos) => s(`/pqrs/${id}`, { metodo: 'PUT', cuerpo: datos }),
  responder: (id, respuesta) => s(`/pqrs/${id}/responder`, { metodo: 'PUT', cuerpo: { respuesta } }),
  eliminar: (id) => s(`/pqrs/${id}`, { metodo: 'DELETE' }),
};
