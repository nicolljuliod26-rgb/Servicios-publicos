import { useState } from 'react';
import { serviciosApi } from '../api/servicios';
import { useDatos } from '../hooks/useDatos';
import { useAccion, useFormulario } from '../hooks/useFormulario';
import Panel from '../components/Panel';
import Tabla from '../components/Tabla';
import Campo from '../components/Campo';
import Alerta from '../components/Alerta';
import SelectorCliente from '../components/SelectorCliente';
import { fecha, hoy } from '../utils/formato';

const TIPOS = [
  { valor: 'Acueducto', texto: 'Acueducto (m³)' },
  { valor: 'Energía', texto: 'Energía (kWh)' },
  { valor: 'Gas', texto: 'Gas (m³)' },
];
const VACIO = { clienteId: '', tipo: 'Acueducto', numeroMedidor: '', fechaInicio: hoy(), estado: '1' };

export default function Servicios() {
  const [filtroCliente, setFiltroCliente] = useState('');
  const { datos: servicios, cargando, error, recargar } = useDatos(
    () => (filtroCliente ? serviciosApi.porCliente(filtroCliente) : serviciosApi.listar()),
    [filtroCliente]
  );
  const { valores, cambiar, reiniciar } = useFormulario(VACIO);
  const [editando, setEditando] = useState(null);
  const accion = useAccion();

  const editar = (s) => {
    setEditando(s);
    reiniciar({ clienteId: String(s.clienteId), tipo: s.tipo, numeroMedidor: s.numeroMedidor, fechaInicio: s.fechaInicio, estado: String(s.estado) });
    accion.limpiar();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelar = () => {
    setEditando(null);
    reiniciar(VACIO);
  };

  const guardar = async (e) => {
    e.preventDefault();
    const resultado = await accion.ejecutar(
      () => (editando
        ? serviciosApi.actualizar(editando.id, { tipo: valores.tipo, numeroMedidor: valores.numeroMedidor, fechaInicio: valores.fechaInicio, estado: Number(valores.estado) })
        : serviciosApi.crear({ clienteId: Number(valores.clienteId) || valores.clienteId, tipo: valores.tipo, numeroMedidor: valores.numeroMedidor, fechaInicio: valores.fechaInicio })),
      (s) => `Servicio de ${s.tipo} ${editando ? 'actualizado' : 'creado'}.`
    );
    if (resultado) {
      cancelar();
      recargar();
    }
  };

  const eliminar = async (s) => {
    if (!window.confirm(`¿Eliminar el servicio de ${s.tipo} (medidor ${s.numeroMedidor})?`)) return;
    if (await accion.ejecutar(() => serviciosApi.eliminar(s.id), 'Servicio eliminado.')) recargar();
  };

  return (
    <>
      <h1>Servicios contratados</h1>

      <Panel titulo={editando ? `Editar servicio #${editando.id}` : 'Nuevo servicio'}>
        <form className="formulario" onSubmit={guardar} noValidate>
          <div className="rejilla-2">
            {editando
              ? <Campo etiqueta="Cliente" nombre="clienteNombre" valor={editando.clienteNombre || `#${editando.clienteId}`} onCambio={() => {}} disabled />
              : <SelectorCliente valor={valores.clienteId} onCambio={cambiar} errorCampo={accion.error?.campo} />}
            <Campo etiqueta="Tipo de servicio" nombre="tipo" tipo="select" opciones={TIPOS} valor={valores.tipo} onCambio={cambiar} errorCampo={accion.error?.campo} />
            <Campo etiqueta="Número de medidor" nombre="numeroMedidor" valor={valores.numeroMedidor} onCambio={cambiar} errorCampo={accion.error?.campo} maxLength={30} />
            <Campo etiqueta="Fecha de inicio" nombre="fechaInicio" tipo="date" max={hoy()} valor={valores.fechaInicio} onCambio={cambiar} errorCampo={accion.error?.campo} />
            {editando && (
              <Campo etiqueta="Estado" nombre="estado" tipo="select" valor={valores.estado} onCambio={cambiar} errorCampo={accion.error?.campo}
                opciones={[{ valor: '1', texto: 'Activo' }, { valor: '0', texto: 'Inactivo' }]} />
            )}
          </div>
          <Alerta error={accion.error} onCerrar={accion.limpiar} />
          <Alerta tipo="exito" mensaje={accion.exito} onCerrar={accion.limpiar} />
          <div className="botones">
            <button className="boton" type="submit" disabled={accion.ocupado}>{editando ? 'Guardar cambios' : 'Crear servicio'}</button>
            {editando && <button className="boton boton-secundario" type="button" onClick={cancelar}>Cancelar</button>}
          </div>
        </form>
      </Panel>

      <Panel titulo="Listado">
        <div className="filtros">
          <SelectorCliente valor={filtroCliente} onCambio={(_, v) => setFiltroCliente(v)} etiqueta="Filtrar por cliente" nombre="filtroCliente" textoVacio="Todos los clientes" />
        </div>
        <Alerta error={error} />
        <Tabla
          cargando={cargando}
          filas={servicios}
          columnas={[
            ...(filtroCliente ? [] : [{ titulo: 'Cliente', campo: 'clienteNombre' }]),
            { titulo: 'Tipo', campo: 'tipo' },
            { titulo: 'Medidor', campo: 'numeroMedidor' },
            { titulo: 'Inicio', render: (s) => fecha(s.fechaInicio) },
            { titulo: 'Estado', render: (s) => <span className={`etiqueta ${s.estado === 1 ? 'ok' : 'gris'}`}>{s.estado === 1 ? 'Activo' : 'Inactivo'}</span> },
            {
              titulo: 'Acciones',
              render: (s) => (
                <div className="acciones">
                  <button type="button" className="boton-enlace" onClick={() => editar(s)}>Editar</button>
                  <button type="button" className="boton-enlace peligro" onClick={() => eliminar(s)}>Eliminar</button>
                </div>
              ),
            },
          ]}
        />
      </Panel>
    </>
  );
}
