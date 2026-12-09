import { useEffect } from 'react'
import { CircleCheck, CircleAlert, X } from 'lucide-react'

// Aviso flotante de éxito o error (se cierra solo después de unos segundos)
export default function Mensaje({ mensaje, onCerrar }) {
  useEffect(() => {
    if (!mensaje) return
    const temporizador = setTimeout(onCerrar, mensaje.tipo === 'error' ? 6000 : 4000)
    return () => clearTimeout(temporizador)
  }, [mensaje])

  if (!mensaje) return null
  const exito = mensaje.tipo === 'exito'

  return (
    <div className="avisos">
      <div className={`aviso ${mensaje.tipo}`} role="alert">
        {exito ? <CircleCheck size={22} /> : <CircleAlert size={22} />}
        <div>
          <strong>{exito ? 'Operación exitosa' : 'No se pudo completar'}</strong>
          <span>{mensaje.texto}</span>
        </div>
        <button className="btn-icono" onClick={onCerrar} aria-label="Cerrar"><X size={16} /></button>
      </div>
    </div>
  )
}
