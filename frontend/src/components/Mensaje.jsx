// Muestra mensajes de éxito o error al usuario
export default function Mensaje({ mensaje, onCerrar }) {
  if (!mensaje) return null
  return (
    <div className={`mensaje ${mensaje.tipo}`} role="alert">
      <span>{mensaje.texto}</span>
      <button className="btn-link" onClick={onCerrar} aria-label="Cerrar">×</button>
    </div>
  )
}
