/**
 * Error de la aplicación con su código HTTP.
 * `campo` indica qué dato falló cuando es un error de validación (400).
 */
class AppError extends Error {
  constructor(mensaje, status = 500, campo = null) {
    super(mensaje);
    this.name = 'AppError';
    this.status = status;
    this.campo = campo;
  }

  static solicitudInvalida(mensaje, campo = null) {
    return new AppError(mensaje, 400, campo);
  }

  static noAutorizado(mensaje = 'Sin sesión válida') {
    return new AppError(mensaje, 401);
  }

  static noEncontrado(mensaje = 'Registro no encontrado') {
    return new AppError(mensaje, 404);
  }

  static conflicto(mensaje) {
    return new AppError(mensaje, 409);
  }

  static servicioNoDisponible(mensaje) {
    return new AppError(mensaje, 503);
  }
}

module.exports = AppError;
