import { useState } from 'react';
import { consumosApi, serviciosApi } from '../api/servicios';
import { useDatos } from '../hooks/useDatos';
import { useAccion, useFormulario } from '../hooks/useFormulario';
import Panel from '../components/Panel';
import Tabla from '../components/Tabla';
import Campo from '../components/Campo';
import Alerta from '../components/Alerta';
import SelectorCliente from '../components/SelectorCliente';
import { fecha, hoy, numero, periodo } from '../utils/formato';

/** Tarjeta con lo que devolvió Open-Meteo al registrar la lectura. */
function DatoExterno({ resultado }) {
  if (!resultado) return null;
  const api = resultado.apiExterna;
  return (
    <div className={`dato-externo ${api ? '' : 'sin-dato'}`}>
      <h3>Dato traído por la API REST externa (Open-Meteo)</h3>
      {api ? (
        <dl className="datos">
          <dt>Ciudad</dt><dd>{api.ciudad} ({numero(api.latitud)}, {numero(api.longitud)})</dd>
          <dt>Periodo consultado</dt><dd>{fecha(api.desde)} a {fecha(api.hasta)}</dd>
          <dt>Temperatura media</dt><dd>{api.temperaturaPromedio === null ? 'Sin dato' : `${numero(api.temperaturaPromedio)} °C`}</dd>
          <dt>Lluvia acumulada</dt><dd>{api.precipitacionTotal === null ? 'Sin dato' : `${numero(api.precipitacionTotal)} mm`}</dd>
        </dl>
      ) : (
        <p>{resultado.aviso}</p>
      )}
      <p className="nota">Este dato queda guardado con la lectura y se usa en el reporte de historial y en el análisis de IA.</p>
    </div>
  );
}

export default function Consumos() {
  const [clienteId, setClienteId] = useState('');
  const [servicioId, setServicioId] = useState('');
  const [ultimoRegistro, setUltimoRegistro] = useState(null);
  const { valores, cambiar, reiniciar } = useFormulario({ cantidad: '', fechaLectura: hoy() });
  const accion = useAccion();

  const { datos: servicios } = useDatos(() => (clienteId ? serviciosApi.porCliente(clienteId) : null), [clienteId]);
  const { datos: consumos, cargando, error, recargar } = useDatos(
    () => (servicioId ? consumosApi.porServicio(servicioId) : null),
    [servicioId]
  );
  const servicio = servicios?.find((s) => String(s.id) === servicioId);

  const elegirCliente = (_, valor) => {
    setClienteId(valor);
    setServicioId('');
    setUltimoRegistro(null);
  };

  const registrar = async (e) => {
    e.preventDefault();
    const resultado = await accion.ejecutar(
      () => consumosApi.registrar({ servicioId: Number(servicioId), cantidad: valores.cantidad, fechaLectura: valores.fechaLectura }),
      (c) => `Lectura de ${periodo(c.periodo)} registrada.`
    );
    if (resultado) {
      setUltimoRegistro(resultado);
      reiniciar({ cantidad: '', fechaLectura: hoy() });
      recargar();
    }
  };

  const eliminar = async (c) => {
    if (!window.confirm(`¿Eliminar la lectura de ${periodo(c.periodo)}?`)) return;
    if (await accion.ejecutar(() => consumosApi.eliminar(c.id), 'Lectura eliminada.')) recargar();
  };

  const opcionesServicio = [
    { valor: '', texto: clienteId ? (servicios?.length ? 'Seleccione un servicio' : 'El cliente no tiene servicios') : 'Primero elija un cliente' },
    ...(servicios || []).map((s) => ({ valor: String(s.id), texto: `${s.tipo} · ${s.numeroMedidor}${s.estado === 1 ? '' : ' (inactivo)'}` })),
  ];

  return (
    <>
      <h1>Consumos (lecturas)</h1>

      <Panel titulo="Seleccione el servicio">
        <div className="rejilla-2">
          <SelectorCliente valor={clienteId} onCambio={elegirCliente} />
          <Campo etiqueta="Servicio contratado" nombre="servicio" tipo="select" valor={servicioId} onCambio={(_, v) => { setServicioId(v); setUltimoRegistro(null); }} opciones={opcionesServicio} disabled={!clienteId} />
        </div>
      </Panel>

      {servicioId && (
        <div className="rejilla-lateral">
          <Panel titulo="Registrar lectura">
            <form className="formulario" onSubmit={registrar} noValidate>
              <Campo etiqueta={`Consumo (${servicio?.unidad || ''})`} nombre="cantidad" tipo="number" min="0.01" step="0.01" valor={valores.cantidad} onCambio={cambiar} errorCampo={accion.error?.campo} />
              <Campo etiqueta="Fecha de lectura" nombre="fechaLectura" tipo="date" max={hoy()} valor={valores.fechaLectura} onCambio={cambiar} errorCampo={accion.error?.campo} ayuda="No puede ser una fecha futura. El periodo (mes) sale de esta fecha." />
              <Alerta error={accion.error} onCerrar={accion.limpiar} />
              <Alerta tipo="exito" mensaje={accion.exito} onCerrar={accion.limpiar} />
              <button className="boton" type="submit" disabled={accion.ocupado || servicio?.estado !== 1}>
                {accion.ocupado ? 'Consultando clima y guardando…' : 'Registrar lectura'}
              </button>
              {servicio?.estado !== 1 && <small className="nota">El servicio está inactivo: no admite lecturas.</small>}
            </form>
            <DatoExterno resultado={ultimoRegistro} />
          </Panel>

          <Panel titulo={`Historial de ${servicio?.tipo || 'consumos'}`}>
            <Alerta error={error} />
            <Tabla
              cargando={cargando}
              filas={consumos}
              columnas={[
                { titulo: 'Periodo', render: (c) => periodo(c.periodo) },
                { titulo: 'Lectura', render: (c) => fecha(c.fechaLectura) },
                { titulo: 'Consumo', alinear: 'right', render: (c) => `${numero(c.cantidad)} ${servicio?.unidad || ''}` },
                { titulo: 'Temp. media', alinear: 'right', render: (c) => (c.clima.temperaturaPromedio === null ? 'Sin dato' : `${numero(c.clima.temperaturaPromedio)} °C`) },
                { titulo: 'Lluvia', alinear: 'right', render: (c) => (c.clima.precipitacionTotal === null ? 'Sin dato' : `${numero(c.clima.precipitacionTotal)} mm`) },
                {
                  titulo: 'Factura',
                  render: (c) => (c.facturaId
                    ? <span className="etiqueta ok">Facturado</span>
                    : <button type="button" className="boton-enlace peligro" onClick={() => eliminar(c)}>Eliminar</button>),
                },
              ]}
            />
          </Panel>
        </div>
      )}
    </>
  );
}
