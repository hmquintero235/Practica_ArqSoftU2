import { useEffect, useState } from 'react'
import { Users, UserPlus, Pencil, Trash2, Search, Mail, Phone, MapPin, Lock } from 'lucide-react'
import { api } from '../api.js'
import { esAdmin } from '../auth.js'
import Mensaje from '../components/Mensaje.jsx'
import Modal from '../components/Modal.jsx'
import Confirmar from '../components/Confirmar.jsx'
import Encabezado from '../components/Encabezado.jsx'

const VACIO = { nombre: '', correo: '', direccion: '', telefono: '' }

// Validaciones del formulario (las mismas reglas que valida el backend)
function validar(form) {
  if (form.nombre.trim().length < 2) return 'El nombre debe tener al menos 2 caracteres'
  if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(form.correo.trim())) return 'Ingresa un correo válido'
  if (form.direccion && form.direccion.trim().length < 3) return 'La dirección debe tener al menos 3 caracteres'
  if (form.telefono && !/^\d{10}$/.test(form.telefono)) return 'El teléfono debe tener 10 dígitos'
  return null
}

export default function Clientes({ sesion }) {
  const [clientes, setClientes] = useState([])
  const [form, setForm] = useState(VACIO)
  const [editando, setEditando] = useState(null)
  const [abierto, setAbierto] = useState(false)
  const [aEliminar, setAEliminar] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [mensaje, setMensaje] = useState(null)
  const admin = esAdmin(sesion)

  const cargar = () =>
    api('/api/clientes').then(setClientes).catch(e => setMensaje({ tipo: 'error', texto: e.message }))

  useEffect(() => { cargar() }, [])

  const filtrados = clientes.filter(c =>
    `${c.nombre} ${c.correo} ${c.telefono ?? ''}`.toLowerCase().includes(busqueda.toLowerCase()))

  const nuevo = () => { setEditando(null); setForm(VACIO); setAbierto(true) }

  const editar = (c) => {
    setEditando(c.codigo)
    setForm({ nombre: c.nombre ?? '', correo: c.correo ?? '', direccion: c.direccion ?? '', telefono: c.telefono ?? '' })
    setAbierto(true)
  }

  const guardar = async (e) => {
    e.preventDefault()
    const error = validar(form)
    if (error) return setMensaje({ tipo: 'error', texto: error })

    // Solo se envían los campos con valor
    const datos = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v !== ''))
    try {
      if (editando) {
        await api(`/api/clientes/${editando}`, { method: 'PATCH', body: datos })
        setMensaje({ tipo: 'exito', texto: 'Cliente actualizado correctamente' })
      } else {
        await api('/api/clientes', { method: 'POST', body: datos })
        setMensaje({ tipo: 'exito', texto: 'Cliente registrado correctamente' })
      }
      setAbierto(false)
      cargar()
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error.message })
    }
  }

  const eliminar = async () => {
    try {
      await api(`/api/clientes/${aEliminar.codigo}`, { method: 'DELETE' })
      setMensaje({ tipo: 'exito', texto: 'Cliente eliminado correctamente' })
      cargar()
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error.message })
    }
    setAEliminar(null)
  }

  return (
    <section>
      <Mensaje mensaje={mensaje} onCerrar={() => setMensaje(null)} />
      <Encabezado icono={<Users size={26} />} color="azul" titulo="Clientes"
        descripcion={`${clientes.length} clientes registrados · servicio-cliente (Bun + Fastify + Neon)`}>
        {admin && <button className="btn-primario" onClick={nuevo}><UserPlus size={18} />Nuevo cliente</button>}
      </Encabezado>

      {!admin && <div className="aviso-rol"><Lock size={18} />Con el rol USUARIO solo puedes consultar clientes. Crear, editar y eliminar es exclusivo del ADMINISTRADOR.</div>}

      <div className="tarjeta">
        <div className="tarjeta-cabecera">
          <h3>Listado de clientes</h3>
          <div className="buscador">
            <Search size={16} />
            <input placeholder="Buscar por nombre, correo o teléfono" value={busqueda} onChange={e => setBusqueda(e.target.value)} />
          </div>
        </div>
        <div className="tabla-contenedor">
          <table>
            <thead>
              <tr><th>Cliente</th><th>Contacto</th><th>Dirección</th>{admin && <th className="derecha">Acciones</th>}</tr>
            </thead>
            <tbody>
              {filtrados.map(c => (
                <tr key={c.codigo}>
                  <td>
                    <div className="celda-persona">
                      <div className="avatar">{c.nombre.slice(0, 2)}</div>
                      <div><strong>{c.nombre}</strong><small>Código #{c.codigo}</small></div>
                    </div>
                  </td>
                  <td>
                    <div className="suave"><Mail size={13} /> {c.correo}</div>
                    {c.telefono && <div className="suave"><Phone size={13} /> {c.telefono}</div>}
                  </td>
                  <td className="suave">{c.direccion ? <><MapPin size={13} /> {c.direccion}</> : '—'}</td>
                  {admin && (
                    <td>
                      <div className="acciones">
                        <button className="btn-icono" title="Editar" onClick={() => editar(c)}><Pencil size={17} /></button>
                        <button className="btn-icono peligro" title="Eliminar" onClick={() => setAEliminar(c)}><Trash2 size={17} /></button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
              {filtrados.length === 0 && (
                <tr><td colSpan={4} className="vacio">
                  <Users size={40} /><strong>{busqueda ? 'Sin resultados' : 'Aún no hay clientes'}</strong>
                  {busqueda ? 'Prueba con otro término de búsqueda.' : admin ? 'Registra el primero con el botón "Nuevo cliente".' : 'Cuando se registren aparecerán aquí.'}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {abierto && (
        <Modal
          titulo={editando ? `Editar cliente #${editando}` : 'Registrar cliente'}
          icono={editando ? <Pencil size={20} /> : <UserPlus size={20} />}
          onCerrar={() => setAbierto(false)}
          pie={<>
            <button className="btn-secundario" onClick={() => setAbierto(false)}>Cancelar</button>
            <button className="btn-primario" form="form-cliente">{editando ? 'Guardar cambios' : 'Registrar cliente'}</button>
          </>}
        >
          <form id="form-cliente" className="formulario" onSubmit={guardar}>
            <label className="completo">Nombre completo *<input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} maxLength={80} placeholder="Ej. Ana Torres" autoFocus /></label>
            <label className="completo">Correo electrónico *<input type="email" value={form.correo} onChange={e => setForm({ ...form, correo: e.target.value })} maxLength={120} placeholder="ana@correo.com" />
              <span className="ayuda-campo">Debe ser único: no puede repetirse entre clientes.</span>
            </label>
            <label>Dirección<input value={form.direccion} onChange={e => setForm({ ...form, direccion: e.target.value })} maxLength={150} placeholder="Ciudad, calle" /></label>
            <label>Teléfono<input value={form.telefono} onChange={e => setForm({ ...form, telefono: e.target.value.replace(/\D/g, '') })} maxLength={10} placeholder="10 dígitos" /></label>
          </form>
        </Modal>
      )}

      {aEliminar && (
        <Confirmar titulo={`¿Eliminar a ${aEliminar.nombre}?`} texto="Esta acción no se puede deshacer."
          onAceptar={eliminar} onCancelar={() => setAEliminar(null)} />
      )}
    </section>
  )
}
