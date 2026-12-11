import { useDatos } from '../hooks/useDatos';
import { estadoServicio } from '../api/auth';
import { URLS } from '../api/config';
import { useAuth } from '../context/AuthContext';
import Panel from '../components/Panel';
import { fecha } from '../utils/formato';

const MICROSERVICIOS = [
  { clave: 'auth', nombre: 'Autenticación', detalle: 'Inicio de sesión con Google (OAuth 2.0) y firma del JWT.' },
  { clave: 'servicios', nombre: 'Servicios públicos', detalle: 'Clientes, servicios, consumos (con clima de Open-Meteo), facturas y PQRS.' },
  { clave: 'reportes', nombre: 'Reportes e IA', detalle: 'Tres reportes PDF y textos sugeridos por IA (Groq).' },
];

export default function Inicio() {
  const { perfil } = useAuth();
  const { datos: estados, cargando, recargar } = useDatos(
    () => Promise.all(MICROSERVICIOS.map((m) => estadoServicio(m.clave))),
    []
  );

  return (
    <>
      <h1>Hola{perfil?.nombre ? `, ${perfil.nombre.split(' ')[0]}` : ''}</h1>

      <Panel titulo="Mi cuenta (GET /api/auth/perfil)">
        {perfil ? (
          <dl className="datos">
            <dt>Nombre</dt><dd>{perfil.nombre}</dd>
            <dt>Correo</dt><dd>{perfil.correo}</dd>
            <dt>Cuenta creada</dt><dd>{fecha(perfil.creadoEn)}</dd>
            <dt>Último ingreso</dt><dd>{fecha(perfil.ultimoIngreso)}</dd>
          </dl>
        ) : <p>Cargando perfil…</p>}
      </Panel>

      <Panel
        titulo="Estado de los microservicios"
        acciones={<button type="button" className="boton boton-secundario" onClick={recargar}>Comprobar</button>}
      >
        <div className="rejilla-3">
          {MICROSERVICIOS.map((m, i) => {
            const estado = estados?.[i];
            return (
              <article key={m.clave} className="tarjeta-servicio">
                <h3>
                  <span className={`punto ${cargando || !estado ? '' : estado.activo ? 'ok' : 'falla'}`} />
                  {m.nombre}
                </h3>
                <p>{m.detalle}</p>
                <code>{URLS[m.clave] || '(sin URL configurada)'}</code>
                <p className="nota">
                  {cargando || !estado ? 'Comprobando…' : estado.activo ? 'Activo' : estado.error || 'No responde'}
                </p>
              </article>
            );
          })}
        </div>
      </Panel>
    </>
  );
}
