/**
 * Error de la aplicación con su código HTTP.
 * `campo` indica qué dato falló (validaciones) y `codigo` es un identificador
 * corto que se usa en las redirecciones del flujo OAuth.
 */
class AppError extends Error {
  constructor(mensaje, status = 500, { campo = null, codigo = null } = {}) {
    super(mensaje);
    this.name = 'AppError';
    this.status = status;
    this.campo = campo;
    this.codigo = codigo;
  }

  static solicitudInvalida(mensaje, campo = null) {
    return new AppError(mensaje, 400, { campo });
  }

  static noAutorizado(mensaje = 'Sin sesión válida', codigo = null) {
    return new AppError(mensaje, 401, { codigo });
  }

  static noEncontrado(mensaje = 'Registro no encontrado') {
    return new AppError(mensaje, 404);
  }

  static servicioNoDisponible(mensaje, codigo = null) {
    return new AppError(mensaje, 503, { codigo });
  }
}

module.exports = AppError;
