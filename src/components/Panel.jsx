/** Tarjeta con título para agrupar contenido. */
export default function Panel({ titulo, acciones, children }) {
  return (
    <section className="panel">
      {(titulo || acciones) && (
        <header className="panel-encabezado">
          {titulo && <h2>{titulo}</h2>}
          {acciones && <div className="panel-acciones">{acciones}</div>}
        </header>
      )}
      {children}
    </section>
  );
}
