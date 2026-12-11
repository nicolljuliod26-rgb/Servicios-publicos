import { useState } from 'react';
import { facturasApi } from '../api/servicios';
import { reportesApi } from '../api/reportes';
import { useDatos } from '../hooks/useDatos';
import { useAccion } from '../hooks/useFormulario';
import Panel from '../components/Panel';
import Campo from '../components/Campo';
import Alerta from '../components/Alerta';
import SelectorCliente from '../components/SelectorCliente';
import { moneda, numeroFactura, periodo } from '../utils/formato';

export default function Reportes() {
  const [clienteFactura, setClienteFactura] = useState('');
  const [facturaId, setFacturaId] = useState('');
  const [clienteHistorial, setClienteHistorial] = useState('');
  const accion = useAccion();

  const { datos: facturas } = useDatos(() => (clienteFactura ? facturasApi.porCliente(clienteFactura) : null), [clienteFactura]);

  const descargar = (funcion) => accion.ejecutar(funcion, (nombre) => `Reporte descargado: ${nombre}`);

  return (
    <>
      <h1>Reportes en PDF</h1>
      <p className="nota">Los genera el microservicio de reportes: pide los datos a servicios públicos con su token y, en historial y PQRS, agrega texto sugerido por IA (Groq).</p>

      <Alerta error={accion.error} onCerrar={accion.limpiar} />
      <Alerta tipo="exito" mensaje={accion.exito} onCerrar={accion.limpiar} />
      {accion.ocupado && <Alerta tipo="info" mensaje="Generando el PDF… (los reportes con IA pueden tardar unos segundos)" />}

      <div className="rejilla-3">
        <Panel titulo="1. Factura">
          <SelectorCliente valor={clienteFactura} onCambio={(_, v) => { setClienteFactura(v); setFacturaId(''); }} nombre="clienteFactura" />
          <Campo etiqueta="Factura" nombre="facturaId" tipo="select" valor={facturaId} onCambio={(_, v) => setFacturaId(v)} disabled={!clienteFactura}
            opciones={[
              { valor: '', texto: facturas?.length ? 'Seleccione una factura' : 'Sin facturas' },
              ...(facturas || []).map((f) => ({ valor: String(f.id), texto: `${numeroFactura(f.id)} · ${f.servicioTipo} · ${periodo(f.periodo)} · ${moneda(f.valorTotal)}` })),
            ]} />
          <button type="button" className="boton" disabled={!facturaId || accion.ocupado} onClick={() => descargar(() => reportesApi.factura(facturaId))}>Descargar factura</button>
        </Panel>

        <Panel titulo="2. Historial de consumos">
          <SelectorCliente valor={clienteHistorial} onCambio={(_, v) => setClienteHistorial(v)} nombre="clienteHistorial" />
          <p className="nota">Incluye el clima de cada periodo y un análisis con recomendación de ahorro sugerido por IA.</p>
          <button type="button" className="boton" disabled={!clienteHistorial || accion.ocupado} onClick={() => descargar(() => reportesApi.consumos(clienteHistorial))}>Descargar historial</button>
        </Panel>

        <Panel titulo="3. PQRS">
          <p className="nota">Listado de todas las PQRS. Para las abiertas, un borrador de respuesta sugerido por IA para revisión del funcionario.</p>
          <button type="button" className="boton" disabled={accion.ocupado} onClick={() => descargar(() => reportesApi.pqrs())}>Descargar reporte de PQRS</button>
        </Panel>
      </div>
    </>
  );
}
