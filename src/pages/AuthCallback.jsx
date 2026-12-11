import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { canjearCodigo } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import Alerta from '../components/Alerta';

// El código es de un solo uso: se evita canjearlo dos veces (React StrictMode
// ejecuta los efectos dos veces en desarrollo).
const codigosCanjeados = new Set();

/**
 * Pantalla a la que vuelve el backend después de Google (APP_REDIRECT_URL).
 * Recibe ?codigo=... (de un solo uso) y lo cambia por el JWT con un POST.
 * El JWT nunca viaja en la URL.
 */
export default function AuthCallback() {
  const [parametros] = useSearchParams();
  const navegar = useNavigate();
  const { iniciarSesion } = useAuth();
  const [error, setError] = useState(null);

  const codigo = parametros.get('codigo');
  const errorUrl = parametros.get('error');
  const mensajeUrl = parametros.get('mensaje');

  useEffect(() => {
    if (errorUrl || !codigo || codigosCanjeados.has(codigo)) return;
    codigosCanjeados.add(codigo);
    canjearCodigo(codigo)
      .then(({ token, cuenta }) => {
        iniciarSesion(token, cuenta);
        navegar('/', { replace: true });
      })
      .catch(setError);
  }, [codigo, errorUrl, iniciarSesion, navegar]);

  const mensajeError = errorUrl
    ? mensajeUrl || 'No se completó el inicio de sesión con Google.'
    : !codigo ? 'No se recibió el código de inicio de sesión.' : error?.message;

  return (
    <div className="pantalla-login">
      <div className="tarjeta-login">
        {mensajeError ? (
          <>
            <h1>No se pudo iniciar sesión</h1>
            <Alerta mensaje={mensajeError} />
            <Link className="boton" to="/login">Volver a intentarlo</Link>
          </>
        ) : (
          <>
            <h1>Validando sesión…</h1>
            <p>Estamos cambiando el código de un solo uso por su token de sesión.</p>
          </>
        )}
      </div>
    </div>
  );
}
