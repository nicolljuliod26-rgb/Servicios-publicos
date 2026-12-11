import { useCallback, useEffect, useState } from 'react';

/**
 * Carga datos con una función async y expone { datos, cargando, error, recargar }.
 * La función puede devolver null cuando todavía no hay qué cargar
 * (por ejemplo, mientras no se ha elegido un cliente).
 */
export function useDatos(cargar, dependencias = []) {
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setDatos(await cargar());
    } catch (e) {
      setError(e);
    } finally {
      setCargando(false);
    }
  }, dependencias);

  useEffect(() => {
    recargar();
  }, [recargar]);

  return { datos, cargando, error, recargar };
}
