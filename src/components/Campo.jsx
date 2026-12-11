/**
 * Campo de formulario reutilizable: input, select o textarea con su etiqueta.
 * Si `errorCampo` coincide con `nombre`, se marca en rojo (error 400 del backend).
 */
export default function Campo({ etiqueta, nombre, valor, onCambio, tipo = 'text', opciones, errorCampo, ayuda, ...resto }) {
  const conError = errorCampo && errorCampo === nombre;
  const comunes = {
    id: nombre,
    name: nombre,
    value: valor ?? '',
    onChange: (e) => onCambio(nombre, e.target.value),
    'aria-invalid': conError || undefined,
    className: conError ? 'con-error' : undefined,
    ...resto,
  };

  let control;
  if (tipo === 'select') {
    control = (
      <select {...comunes}>
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>{o.texto}</option>
        ))}
      </select>
    );
  } else if (tipo === 'textarea') {
    control = <textarea rows={4} {...comunes} />;
  } else {
    control = <input type={tipo} {...comunes} />;
  }

  return (
    <label className="campo" htmlFor={nombre}>
      <span>{etiqueta}</span>
      {control}
      {ayuda && <small>{ayuda}</small>}
    </label>
  );
}
