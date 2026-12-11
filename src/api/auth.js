import { URLS } from './config';
import { peticion } from './http';

/** El inicio de sesión empieza en el backend: él redirige a Google. */
export const urlIngresoGoogle = () => `${URLS.auth}/api/auth/google`;

export const canjearCodigo = (codigo) => peticion('auth', '/api/auth/oauth/token', { metodo: 'POST', cuerpo: { codigo } });
export const obtenerPerfil = () => peticion('auth', '/api/auth/perfil');

/** GET / de cada microservicio, para mostrar si está activo. */
export async function estadoServicio(servicio) {
  try {
    const datos = await peticion(servicio, '/');
    return { activo: datos?.estado === 'activo', datos };
  } catch (error) {
    return { activo: false, error: error.message };
  }
}
