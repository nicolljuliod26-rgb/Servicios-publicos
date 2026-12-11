import { useDatos } from '../hooks/useDatos';
import { clientesApi } from '../api/servicios';
import Campo from './Campo';
import Alerta from './Alerta';

/** Lista desplegable de clientes activos, reutilizada en varias pantallas. */
export default function SelectorCliente({ valor, onCambio, etiqueta = 'Cliente', nombre = 'clienteId', errorCampo, textoVacio = 'Seleccione un cliente' }) {
  const { datos: clientes, error } = useDatos(() => clientesApi.listar(), []);

  if (error) return <Alerta error={error} />;
  const opciones = [
    { valor: '', texto: clientes ? textoVacio : 'Cargando clientes…' },
    ...(clientes || []).map((c) => ({ valor: String(c.id), texto: `${c.nombre} · ${c.documento}` })),
  ];
  return <Campo etiqueta={etiqueta} nombre={nombre} tipo="select" valor={valor} onCambio={onCambio} opciones={opciones} errorCampo={errorCampo} />;
}
