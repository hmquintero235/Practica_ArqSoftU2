// Encabezado de cada página: icono del módulo, título, descripción y acciones
export default function Encabezado({ icono, color, titulo, descripcion, children }) {
  return (
    <div className="encabezado">
      <div className="encabezado-titulo">
        <div className={`icono-modulo ${color}`}>{icono}</div>
        <div>
          <h1>{titulo}</h1>
          <p>{descripcion}</p>
        </div>
      </div>
      <div className="herramientas">{children}</div>
    </div>
  )
}
