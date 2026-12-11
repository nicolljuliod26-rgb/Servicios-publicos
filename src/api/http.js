import { URLS, NOMBRES_SERVICIO } from './config';

const CLAVE_TOKEN = 'sp_token';

/** Error con un mensaje listo para mostrar a la persona usuaria. */
export class ApiError extends Error {
  constructor(mensaje, status = 0, campo = null) {
    super(mensaje);
    this.status = status;
    this.campo = campo;
  }
}

// ---------- Token (guardado en localStorage) ----------
export const tokenGuardado = () => localStorage.getItem(CLAVE_TOKEN);
export const guardarToken = (token) => localStorage.setItem(CLAVE_TOKEN, token);
export const borrarToken = () => localStorage.removeItem(CLAVE_TOKEN);

/** Lee el vencimiento del JWT (sin verificarlo: eso lo hace cada microservicio). */
export function tokenVencido(token) {
  try {
    const carga = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return !carga.exp || carga.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

// Quien quiera enterarse de un 401 (el AuthContext) se registra aquí.
let alPerderSesion = () => {};
export const registrarAlPerderSesion = (funcion) => { alPerderSesion = funcion; };

/**
 * Única función que hace peticiones HTTP en toda la app.
 * - Agrega el token.
 * - Convierte cualquier error en un ApiError con un mensaje legible.
 */
export async function peticion(servicio, ruta, { metodo = 'GET', cuerpo, comoArchivo = false } = {}) {
  const token = tokenGuardado();
  const encabezados = {};
  if (token) encabezados.Authorization = `Bearer ${token}`;
  if (cuerpo !== undefined) encabezados['Content-Type'] = 'application/json';

  let respuesta;
  try {
    respuesta = await fetch(`${URLS[servicio]}${ruta}`, {
      method: metodo,
      headers: encabezados,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new ApiError(`No se pudo conectar con el microservicio de ${NOMBRES_SERVICIO[servicio]}. Verifique que esté encendido.`);
  }

  if (respuesta.ok) {
    if (comoArchivo) return respuesta;
    return respuesta.status === 204 ? null : respuesta.json();
  }

  const datos = await respuesta.json().catch(() => ({}));
  if (respuesta.status === 401) {
    alPerderSesion(datos.error);
  }
  throw new ApiError(datos.error || mensajePorCodigo(respuesta.status), respuesta.status, datos.campo || null);
}

function mensajePorCodigo(status) {
  if (status === 404) return 'No se encontró el recurso solicitado.';
  if (status === 409) return 'La operación entra en conflicto con otros datos.';
  if (status === 502 || status === 503) return 'Un servicio del que depende esta operación no responde. Intente en un momento.';
  return 'Ocurrió un error inesperado. Intente de nuevo.';
}
