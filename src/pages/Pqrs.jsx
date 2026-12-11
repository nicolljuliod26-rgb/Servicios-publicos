import { useState } from 'react';
import { pqrsApi } from '../api/servicios';
import { useDatos } from '../hooks/useDatos';
import { useAccion, useFormulario } from '../hooks/useFormulario';
import Panel from '../components/Panel';
import Tabla from '../components/Tabla';
import Campo from '../components/Campo';
import Alerta from '../components/Alerta';
import SelectorCliente from '../components/SelectorCliente';
import { fecha, radicado } from '../utils/formato';

const TIPOS = ['Petición', 'Queja', 'Reclamo', 'Sugerencia'].map((t) => ({ valor: t, texto: t }));
const VACIO = { clienteId: '', tipo: 'Petición', asunto: '', descripcion: '' };

export default function Pqrs() {
  const [filtro, setFiltro] = useState('');
  const { datos: lista, cargando, error, recargar } = useDatos(() => pqrsApi.listar(filtro), [filtro]);
  const { valores, cambiar, reiniciar } = useFormulario(VACIO);
  const [editando, setEditando] = useState(null);
  const [respondiendo, setRespondiendo] = useState(null);
  const [respuesta, setRespuesta] = useState('');
  const accion = useAccion();

  const editar = (p) => {
    setEditando(p);
    setRespondiendo(null);
    reiniciar({ clienteId: String(p.clienteId), tipo: p.tipo, asunto: p.asunto, descripcion: p.descripcion });
    accion.limpiar();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelar = () => {
    setEditando(null);
    reiniciar(VACIO);
  };

  const guardar = async (e) => {
    e.preventDefault();
    const { tipo, asunto, descripcion } = valores;
    const resultado = await accion.ejecutar(
      () => (editando
        ? pqrsApi.actualizar(editando.id, { tipo, asunto, descripcion })
        : pqrsApi.crear({ clienteId: Number(valores.clienteId) || valores.clienteId, tipo, asunto, descripcion })),
      (p) => `${radicado(p.id)} ${editando ? 'actualizada' : 'radicada (estado: abierta)'}.`
    );
    if (resultado) {
      cancelar();
      recargar();
    }
  };

  const enviarRespuesta = async (e) => {
    e.preventDefault();
    const resultado = await accion.ejecutar(
      () => pqrsApi.responder(respondiendo.id, respuesta),
      (p) => `${radicado(p.id)} respondida.`
    );
    if (resultado) {
      setRespondiendo(null);
      setRespuesta('');
      recargar();
    }
  };

  const eliminar = async (p) => {
    if (!window.confirm(`¿Eliminar ${radicado(p.id)}?`)) return;
    if (await accion.ejecutar(() => pqrsApi.eliminar(p.id), 'PQRS eliminada.')) recargar();
  };

  return (
    <>
      <h1>PQRS</h1>

      <Panel titulo={editando ? `Editar ${radicado(editando.id)}` : 'Radicar PQRS'}>
        <form className="formulario" onSubmit={guardar} noValidate>
          <div className="rejilla-2">
            {editando
              ? <Campo etiqueta="Cliente" nombre="clienteNombre" valor={editando.clienteNombre} onCambio={() => {}} disabled />
              : <SelectorCliente valor={valores.clienteId} onCambio={cambiar} errorCampo={accion.error?.campo} />}
            <Campo etiqueta="Tipo" nombre="tipo" tipo="select" opciones={TIPOS} valor={valores.tipo} onCambio={cambiar} errorCampo={accion.error?.campo} />
          </div>
          <Campo etiqueta="Asunto" nombre="asunto" valor={valores.asunto} onCambio={cambiar} errorCampo={accion.error?.campo} maxLength={150} />
          <Campo etiqueta="Descripción" nombre="descripcion" tipo="textarea" valor={valores.descripcion} onCambio={cambiar} errorCampo={accion.error?.campo} maxLength={1000} ayuda={`${valores.descripcion.length}/1000 caracteres`} />
          {!editando && <Alerta error={accion.error} onCerrar={accion.limpiar} />}
          <div className="botones">
            <button className="boton" type="submit" disabled={accion.ocupado}>{editando ? 'Guardar cambios' : 'Radicar'}</button>
            {editando && <button className="boton boton-secundario" type="button" onClick={cancelar}>Cancelar</button>}
          </div>
        </form>
      </Panel>

      {respondiendo && (
        <Panel titulo={`Responder ${radicado(respondiendo.id)} · ${respondiendo.clienteNombre}`}>
          <p className="cita"><strong>{respondiendo.asunto}.</strong> {respondiendo.descripcion}</p>
          <form className="formulario" onSubmit={enviarRespuesta} noValidate>
            <Campo etiqueta="Respuesta definitiva" nombre="respuesta" tipo="textarea" valor={respuesta} onCambio={(_, v) => setRespuesta(v)} errorCampo={accion.error?.campo} maxLength={2000}
              ayuda="Al guardar, la PQRS pasa a estado 'respondida'. El borrador de IA está en el reporte PDF de PQRS." />
            <div className="botones">
              <button className="boton" type="submit" disabled={accion.ocupado}>Registrar respuesta</button>
              <button className="boton boton-secundario" type="button" onClick={() => setRespondiendo(null)}>Cancelar</button>
            </div>
          </form>
        </Panel>
      )}

      {(editando || respondiendo) && <Alerta error={accion.error} onCerrar={accion.limpiar} />}
      <Alerta tipo="exito" mensaje={accion.exito} onCerrar={accion.limpiar} />

      <Panel titulo="Listado">
        <div className="filtros">
          <Campo etiqueta="Estado" nombre="filtro" tipo="select" valor={filtro} onCambio={(_, v) => setFiltro(v)}
            opciones={[{ valor: '', texto: 'Todas' }, { valor: 'abierta', texto: 'Abiertas' }, { valor: 'respondida', texto: 'Respondidas' }]} />
        </div>
        <Alerta error={error} />
        <Tabla
          cargando={cargando}
          filas={lista}
          columnas={[
            { titulo: 'Radicado', render: (p) => radicado(p.id) },
            { titulo: 'Fecha', render: (p) => fecha(p.fechaCreacion) },
            { titulo: 'Cliente', campo: 'clienteNombre' },
            { titulo: 'Tipo', campo: 'tipo' },
            { titulo: 'Asunto', render: (p) => <span title={p.respuesta ? `Respuesta: ${p.respuesta}` : p.descripcion}>{p.asunto}</span> },
            { titulo: 'Estado', render: (p) => <span className={`etiqueta ${p.estado === 'abierta' ? 'aviso' : 'ok'}`}>{p.estado === 'abierta' ? 'Abierta' : 'Respondida'}</span> },
            {
              titulo: 'Acciones',
              render: (p) => (p.estado === 'abierta' ? (
                <div className="acciones">
                  <button type="button" className="boton-enlace" onClick={() => { setRespondiendo(p); setEditando(null); setRespuesta(''); accion.limpiar(); }}>Responder</button>
                  <button type="button" className="boton-enlace" onClick={() => editar(p)}>Editar</button>
                  <button type="button" className="boton-enlace peligro" onClick={() => eliminar(p)}>Eliminar</button>
                </div>
              ) : <span className="nota">por {p.respondidaPor}</span>),
            },
          ]}
        />
      </Panel>
    </>
  );
}
