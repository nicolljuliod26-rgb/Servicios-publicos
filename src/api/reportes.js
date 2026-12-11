import { peticion } from './http';

/** Pide un PDF al microservicio de reportes y lo descarga en el navegador. */
async function descargar(ruta, nombrePorDefecto) {
  const respuesta = await peticion('reportes', `/api/reportes${ruta}`, { comoArchivo: true });
  const archivo = await respuesta.blob();

  const disposicion = respuesta.headers.get('Content-Disposition') || '';
  const nombre = disposicion.match(/filename="([^"]+)"/)?.[1] || nombrePorDefecto;

  const url = URL.createObjectURL(archivo);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return nombre;
}

export const reportesApi = {
  factura: (facturaId) => descargar(`/factura/${facturaId}`, `factura_${facturaId}.pdf`),
  consumos: (clienteId) => descargar(`/consumos/${clienteId}`, `historial_consumos_${clienteId}.pdf`),
  pqrs: () => descargar('/pqrs', 'reporte_pqrs.pdf'),
};
