const NOMBRES_CAMPO = {
  documento: 'Documento', nombre: 'Nombre', direccion: 'Dirección', ciudad: 'Ciudad', telefono: 'Teléfono',
  clienteId: 'Cliente', servicioId: 'Servicio', tipo: 'Tipo', numeroMedidor: 'Número de medidor',
  estado: 'Estado', fechaInicio: 'Fecha de inicio', cantidad: 'Consumo', fechaLectura: 'Fecha de lectura',
  consumoId: 'Consumo', asunto: 'Asunto', descripcion: 'Descripción', respuesta: 'Respuesta', codigo: 'Código',
};

/**
 * Muestra un mensaje legible. Acepta un texto o un ApiError (con su campo).
 * tipo: 'error' | 'exito' | 'info' | 'aviso'
 */
export default function Alerta({ tipo = 'error', mensaje, error, onCerrar }) {
  const texto = mensaje ?? error?.message;
  if (!texto) return null;
  const campo = error?.campo ? NOMBRES_CAMPO[error.campo] || error.campo : null;

  return (
    <div className={`alerta alerta-${tipo}`} role={tipo === 'error' ? 'alert' : 'status'}>
      <div>
        {campo && <strong>{campo}: </strong>}
        {texto}
        {error?.status === 409 && <span className="alerta-detalle"> (conflicto con datos existentes)</span>}
      </div>
      {onCerrar && (
        <button type="button" className="boton-icono" onClick={onCerrar} aria-label="Cerrar">×</button>
      )}
    </div>
  );
}
