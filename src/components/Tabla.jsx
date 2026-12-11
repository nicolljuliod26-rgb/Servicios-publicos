/**
 * Tabla reutilizable.
 * columnas: [{ titulo, campo | render(fila), alinear }]
 */
export default function Tabla({ columnas, filas, vacio = 'Sin registros', cargando = false, claveFila = (f) => f.id }) {
  return (
    <div className="tabla-contenedor">
      <table className="tabla">
        <thead>
          <tr>
            {columnas.map((c) => (
              <th key={c.titulo} style={{ textAlign: c.alinear || 'left' }}>{c.titulo}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cargando && (
            <tr><td colSpan={columnas.length} className="tabla-vacia">Cargando…</td></tr>
          )}
          {!cargando && (!filas || filas.length === 0) && (
            <tr><td colSpan={columnas.length} className="tabla-vacia">{vacio}</td></tr>
          )}
          {!cargando && filas?.map((fila) => (
            <tr key={claveFila(fila)}>
              {columnas.map((c) => (
                <td key={c.titulo} style={{ textAlign: c.alinear || 'left' }}>
                  {c.render ? c.render(fila) : fila[c.campo]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
