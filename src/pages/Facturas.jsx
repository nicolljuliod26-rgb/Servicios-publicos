import { useState } from 'react';
import { consumosApi, facturasApi, serviciosApi } from '../api/servicios';
import { reportesApi } from '../api/reportes';
import { useDatos } from '../hooks/useDatos';
import { useAccion } from '../hooks/useFormulario';
import Panel from '../components/Panel';
import Tabla from '../components/Tabla';
import Campo from '../components/Campo';
import Alerta from '../components/Alerta';
import SelectorCliente from '../components/SelectorCliente';
import { fecha, moneda, numero, numeroFactura, periodo } from '../utils/formato';

/** Lecturas del cliente que todavía no tienen factura. */
async function consumosSinFactura(clienteId) {
  const servicios = await serviciosApi.porCliente(clienteId);
  const listas = await Promise.all(servicios.map(async (s) => (await consumosApi.porServicio(s.id)).map((c) => ({ ...c, servicio: s }))));
  return listas.flat().filter((c) => !c.facturaId);
}

export default function Facturas() {
  const [clienteId, setClienteId] = useState('');
  const [consumoId, setConsumoId] = useState('');
  const accion = useAccion();

  const facturas = useDatos(() => (clienteId ? facturasApi.porCliente(clienteId) : null), [clienteId]);
  const pendientes = useDatos(() => (clienteId ? consumosSinFactura(clienteId) : null), [clienteId]);

  const recargarTodo = () => {
    facturas.recargar();
    pendientes.recargar();
  };

  const generar = async (e) => {
    e.preventDefault();
    const factura = await accion.ejecutar(
      () => facturasApi.generar(Number(consumoId)),
      (f) => `Factura ${numeroFactura(f.id)} generada por ${moneda(f.valorTotal)} (valor calculado en el servidor).`
    );
    if (factura) {
      setConsumoId('');
      recargarTodo();
    }
  };

  const pagar = async (f) => {
    if (!window.confirm(`¿Marcar la factura ${numeroFactura(f.id)} como pagada?`)) return;
    if (await accion.ejecutar(() => facturasApi.pagar(f.id), `Factura ${numeroFactura(f.id)} marcada como pagada.`)) facturas.recargar();
  };

  const descargar = (f) => accion.ejecutar(() => reportesApi.factura(f.id), (nombre) => `Descargado: ${nombre}`);

  const opcionesConsumo = [
    { valor: '', texto: pendientes.datos?.length ? 'Seleccione una lectura sin facturar' : 'No hay lecturas pendientes de facturar' },
    ...(pendientes.datos || []).map((c) => ({ valor: String(c.id), texto: `${c.servicio.tipo} · ${periodo(c.periodo)} · ${numero(c.cantidad)} ${c.servicio.unidad}` })),
  ];

  return (
    <>
      <h1>Facturas</h1>
      <Panel titulo="Cliente">
        <SelectorCliente valor={clienteId} onCambio={(_, v) => { setClienteId(v); setConsumoId(''); accion.limpiar(); }} />
      </Panel>

      {clienteId && (
        <>
          <Panel titulo="Generar factura">
            <form className="formulario en-linea" onSubmit={generar}>
              <Campo etiqueta="Lectura" nombre="consumoId" tipo="select" valor={consumoId} onCambio={(_, v) => setConsumoId(v)} opciones={opcionesConsumo} errorCampo={accion.error?.campo} />
              <button className="boton" type="submit" disabled={!consumoId || accion.ocupado}>Generar</button>
            </form>
            <p className="nota">Solo se envía el id de la lectura: la tarifa y el valor los calcula el microservicio según el tipo de servicio.</p>
          </Panel>

          <Alerta error={accion.error} onCerrar={accion.limpiar} />
          <Alerta tipo="exito" mensaje={accion.exito} onCerrar={accion.limpiar} />

          <Panel titulo="Facturas del cliente">
            <Alerta error={facturas.error} />
            <Tabla
              cargando={facturas.cargando}
              filas={facturas.datos}
              columnas={[
                { titulo: 'Número', render: (f) => numeroFactura(f.id) },
                { titulo: 'Servicio', campo: 'servicioTipo' },
                { titulo: 'Periodo', render: (f) => periodo(f.periodo) },
                { titulo: 'Consumo', alinear: 'right', render: (f) => `${numero(f.cantidad)} ${f.unidad}` },
                { titulo: 'Total', alinear: 'right', render: (f) => moneda(f.valorTotal) },
                { titulo: 'Vence', render: (f) => fecha(f.fechaVencimiento) },
                { titulo: 'Estado', render: (f) => <span className={`etiqueta ${f.estado === 'pagada' ? 'ok' : 'aviso'}`}>{f.estado === 'pagada' ? 'Pagada' : 'Pendiente'}</span> },
                {
                  titulo: 'Acciones',
                  render: (f) => (
                    <div className="acciones">
                      {f.estado !== 'pagada' && <button type="button" className="boton-enlace" onClick={() => pagar(f)}>Marcar pagada</button>}
                      <button type="button" className="boton-enlace" onClick={() => descargar(f)}>PDF</button>
                    </div>
                  ),
                },
              ]}
            />
          </Panel>
        </>
      )}
    </>
  );
}
