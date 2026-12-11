import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { borrarToken, guardarToken, registrarAlPerderSesion, tokenGuardado, tokenVencido } from '../api/http';
import { obtenerPerfil } from '../api/auth';

const AuthContext = createContext(null);

/** Mantiene la sesión: el JWT queda en localStorage y el perfil en memoria. */
export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    const guardado = tokenGuardado();
    if (guardado && tokenVencido(guardado)) {
      borrarToken();
      return null;
    }
    return guardado;
  });
  const [perfil, setPerfil] = useState(null);
  const [avisoSesion, setAvisoSesion] = useState(null);

  const cerrarSesion = useCallback((motivo = null) => {
    borrarToken();
    setToken(null);
    setPerfil(null);
    setAvisoSesion(motivo);
  }, []);

  const iniciarSesion = useCallback((nuevoToken, cuenta) => {
    guardarToken(nuevoToken);
    setToken(nuevoToken);
    setPerfil(cuenta);
    setAvisoSesion(null);
  }, []);

  // Si cualquier microservicio responde 401, la sesión se cierra.
  useEffect(() => {
    registrarAlPerderSesion((mensaje) => cerrarSesion(mensaje || 'Su sesión ya no es válida. Inicie sesión de nuevo.'));
  }, [cerrarSesion]);

  // Al recargar la página se vuelve a pedir el perfil.
  useEffect(() => {
    if (token && !perfil) {
      obtenerPerfil().then(setPerfil).catch(() => {});
    }
  }, [token, perfil]);

  // Cierra la sesión cuando el JWT vence.
  useEffect(() => {
    if (!token) return undefined;
    const intervalo = setInterval(() => {
      if (tokenVencido(token)) cerrarSesion('La sesión expiró. Inicie sesión de nuevo.');
    }, 30000);
    return () => clearInterval(intervalo);
  }, [token, cerrarSesion]);

  const valor = useMemo(
    () => ({ token, perfil, autenticado: Boolean(token), avisoSesion, iniciarSesion, cerrarSesion }),
    [token, perfil, avisoSesion, iniciarSesion, cerrarSesion]
  );
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
