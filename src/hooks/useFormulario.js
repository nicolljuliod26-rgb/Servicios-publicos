import { useCallback, useState } from 'react';

/** Estado de un formulario: valores, cambiar(campo, valor) y reiniciar(). */
export function useFormulario(inicial) {
  const [valores, setValores] = useState(inicial);
  const cambiar = useCallback((campo, valor) => setValores((v) => ({ ...v, [campo]: valor })), []);
  const reiniciar = useCallback((nuevos = inicial) => setValores(nuevos), [inicial]);
  return { valores, cambiar, reiniciar, setValores };
}

/**
 * Ejecuta una acción contra el backend y guarda el resultado para mostrarlo:
 * { ejecutar, ocupado, error, exito, limpiar }
 */
export function useAccion() {
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(null);

  const ejecutar = useCallback(async (accion, mensajeExito) => {
    setOcupado(true);
    setError(null);
    setExito(null);
    try {
      const resultado = await accion();
      if (mensajeExito) setExito(typeof mensajeExito === 'function' ? mensajeExito(resultado) : mensajeExito);
      return resultado;
    } catch (e) {
      setError(e);
      return undefined;
    } finally {
      setOcupado(false);
    }
  }, []);

  const limpiar = useCallback(() => { setError(null); setExito(null); }, []);
  return { ejecutar, ocupado, error, exito, limpiar };
}
