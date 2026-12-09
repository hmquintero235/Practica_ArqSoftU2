import { Trash2 } from 'lucide-react'
import Modal from './Modal.jsx'

// Confirmación antes de eliminar un registro
export default function Confirmar({ titulo, texto, onAceptar, onCancelar }) {
  return (
    <Modal
      titulo="Confirmar eliminación"
      onCerrar={onCancelar}
      pie={<>
        <button className="btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button className="btn-peligro" onClick={onAceptar}><Trash2 size={16} />Sí, eliminar</button>
      </>}
    >
      <div className="confirmar">
        <div className="icono-modulo"><Trash2 size={24} /></div>
        <h3>{titulo}</h3>
        <p>{texto}</p>
      </div>
    </Modal>
  )
}
