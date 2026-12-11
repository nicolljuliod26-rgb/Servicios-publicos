import { useState } from 'react';
import { clientesApi } from '../api/servicios';
import { useDatos } from '../hooks/useDatos';
import { useAccion, useFormulario } from '../hooks/useFormulario';
import Panel from '../components/Panel';
import Tabla from '../components/Tabla';
import Campo from '../components/Campo';
import Alerta from '../components/Alerta';

const VACIO = { documento: '', nombre: '', direccion: '', ciudad: '', telefono: '' };

export default function Clientes() {
  const { datos: clientes, cargando, error, recargar } = useDatos(() => clientesApi.listar(), []);
  const { valores, cambiar, reiniciar } = useFormulario(VACIO);
  const [editandoId, setEditandoId] = useState(null);
  const [detalle, setDetalle] = useState(null);
  const accion = useAccion();

  const editar = (cliente) => {
    setEditandoId(cliente.id);
    reiniciar({
      documento: cliente.documento, nombre: cliente.nombre, direccion: cliente.direccion,
      ciudad: cliente.ciudad, telefono: cliente.telefono || '',
    });
    accion.limpiar();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelar = () => {
    setEditandoId(null);
    reiniciar(VACIO);
  };

  const guardar = async (e) => {
    e.preventDefault();
    const datos = { ...valores, telefono: valores.telefono || null };
    const resultado = await accion.ejecutar(
      () => (editandoId ? clientesApi.actualizar(editandoId, datos) : clientesApi.crear(datos)),
      (c) => (editandoId ? `Cliente "${c.nombre}" actualizado.` : `Cliente "${c.nombre}" creado.`)
    );
    if (resultado) {
      cancelar();
      recargar();
    }
  };

  const eliminar = async (cliente) => {
    if (!window.confirm(`¿Eliminar a ${cliente.nombre}? (borrado lógico: deja de aparecer en los listados)`)) return;
    const ok = await accion.ejecutar(() => clientesApi.eliminar(cliente.id), 'Cliente eliminado.');
    if (ok) {
      if (detalle?.id === cliente.id) setDetalle(null);
      recargar();
    }
  };

  const verDetalle = (cliente) => accion.ejecutar(async () => setDetalle(await clientesApi.obtener(cliente.id)));

  return (
    <>
      <h1>Clientes</h1>

      <Panel titulo={editandoId ? `Editar cliente #${editandoId}` : 'Nuevo cliente'}>
        <form className="formulario" onSubmit={guardar} noValidate>
          <div className="rejilla-2">
            <Campo etiqueta="Documento" nombre="documento" valor={valores.documento} onCambio={cambiar} errorCampo={accion.error?.campo} maxLength={20} />
            <Campo etiqueta="Nombre o razón social" nombre="nombre" valor={valores.nombre} onCambio={cambiar} errorCampo={accion.error?.campo} maxLength={120} />
            <Campo etiqueta="Dirección" nombre="direccion" valor={valores.direccion} onCambio={cambiar} errorCampo={accion.error?.campo} maxLength={200} />
            <Campo etiqueta="Ciudad" nombre="ciudad" valor={valores.ciudad} onCambio={cambiar} errorCampo={accion.error?.campo} maxLength={80} ayuda="Se usa para consultar el clima en Open-Meteo." />
            <Campo etiqueta="Teléfono (opcional)" nombre="telefono" valor={valores.telefono} onCambio={cambiar} errorCampo={accion.error?.campo} maxLength={20} />
          </div>
          <Alerta error={accion.error} onCerrar={accion.limpiar} />
          <Alerta tipo="exito" mensaje={accion.exito} onCerrar={accion.limpiar} />
          <div className="botones">
            <button className="boton" type="submit" disabled={accion.ocupado}>{editandoId ? 'Guardar cambios' : 'Crear cliente'}</button>
            {editandoId && <button className="boton boton-secundario" type="button" onClick={cancelar}>Cancelar</button>}
          </div>
        </form>
      </Panel>

      <Panel titulo="Clientes activos">
        <Alerta error={error} />
        <Tabla
          cargando={cargando}
          filas={clientes}
          columnas={[
            { titulo: 'Documento', campo: 'documento' },
            { titulo: 'Nombre', campo: 'nombre' },
            { titulo: 'Ciudad', campo: 'ciudad' },
            { titulo: 'Teléfono', render: (c) => c.telefono || '—' },
            {
              titulo: 'Acciones',
              render: (c) => (
                <div className="acciones">
                  <button type="button" className="boton-enlace" onClick={() => verDetalle(c)}>Ver servicios</button>
                  <button type="button" className="boton-enlace" onClick={() => editar(c)}>Editar</button>
                  <button type="button" className="boton-enlace peligro" onClick={() => eliminar(c)}>Eliminar</button>
                </div>
              ),
            },
          ]}
        />
      </Panel>

      {detalle && (
        <Panel
          titulo={`Servicios de ${detalle.nombre} (GET /api/clientes/${detalle.id})`}
          acciones={<button type="button" className="boton boton-secundario" onClick={() => setDetalle(null)}>Cerrar</button>}
        >
          <Tabla
            filas={detalle.servicios}
            vacio="Este cliente no tiene servicios contratados."
            columnas={[
              { titulo: 'Tipo', campo: 'tipo' },
              { titulo: 'Medidor', campo: 'numeroMedidor' },
              { titulo: 'Unidad', campo: 'unidad' },
              { titulo: 'Estado', render: (s) => <span className={`etiqueta ${s.estado === 1 ? 'ok' : 'gris'}`}>{s.estado === 1 ? 'Activo' : 'Inactivo'}</span> },
            ]}
          />
        </Panel>
      )}
    </>
  );
}
