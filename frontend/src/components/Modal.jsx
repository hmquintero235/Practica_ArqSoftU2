import { useEffect } from 'react'
import { X } from 'lucide-react'

// Ventana modal reutilizable (se cierra con Esc o con el botón X)
export default function Modal({ titulo, icono, grande, onCerrar, pie, children }) {
  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [onCerrar])

  return (
    <div className="fondo-modal" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div className={`modal ${grande ? 'grande' : ''}`} role="dialog" aria-modal="true">
        <div className="modal-cabecera">
          <h3>{icono}{titulo}</h3>
          <button className="btn-icono" onClick={onCerrar} aria-label="Cerrar"><X size={20} /></button>
        </div>
        <div className="modal-cuerpo">{children}</div>
        {pie && <div className="modal-pie">{pie}</div>}
      </div>
    </div>
  )
}
