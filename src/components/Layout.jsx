import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ENLACES = [
  { ruta: '/', texto: 'Inicio', fin: true },
  { ruta: '/clientes', texto: 'Clientes' },
  { ruta: '/servicios', texto: 'Servicios' },
  { ruta: '/consumos', texto: 'Consumos' },
  { ruta: '/facturas', texto: 'Facturas' },
  { ruta: '/pqrs', texto: 'PQRS' },
  { ruta: '/reportes', texto: 'Reportes PDF' },
];

export default function Layout() {
  const { perfil, cerrarSesion } = useAuth();

  return (
    <div className="app">
      <header className="barra">
        <div className="marca">
          <span className="marca-logo" aria-hidden="true">◆</span>
          <span>Servicios Públicos</span>
        </div>
        <nav className="menu">
          {ENLACES.map((e) => (
            <NavLink key={e.ruta} to={e.ruta} end={e.fin} className={({ isActive }) => (isActive ? 'activo' : undefined)}>
              {e.texto}
            </NavLink>
          ))}
        </nav>
        <div className="usuario">
          {perfil?.fotoUrl && <img src={perfil.fotoUrl} alt="" referrerPolicy="no-referrer" />}
          <span title={perfil?.correo}>{perfil?.nombre || 'Cargando…'}</span>
          <button type="button" className="boton boton-secundario" onClick={() => cerrarSesion()}>Salir</button>
        </div>
      </header>
      <main className="contenido">
        <Outlet />
      </main>
    </div>
  );
}
