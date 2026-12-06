import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { esAdmin } from '../auth.js'
import Mensaje from '../components/Mensaje.jsx'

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
  const [mensaje, setMensaje] = useState(null)
  const admin = esAdmin(sesion)

  const cargar = () =>
    api('/api/clientes').then(setClientes).catch(e => setMensaje({ tipo: 'error', texto: e.message }))

  useEffect(() => { cargar() }, [])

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
      setForm(VACIO)
      setEditando(null)
      cargar()
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error.message })
    }
  }

  const editar = (c) => {
    setEditando(c.codigo)
    setForm({ nombre: c.nombre ?? '', correo: c.correo ?? '', direccion: c.direccion ?? '', telefono: c.telefono ?? '' })
  }

  const eliminar = async (c) => {
    if (!window.confirm(`¿Eliminar al cliente ${c.nombre}?`)) return
    try {
      await api(`/api/clientes/${c.codigo}`, { method: 'DELETE' })
      setMensaje({ tipo: 'exito', texto: 'Cliente eliminado correctamente' })
      cargar()
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error.message })
    }
  }

  return (
    <section>
      <h2>Clientes</h2>
      <Mensaje mensaje={mensaje} onCerrar={() => setMensaje(null)} />

      {admin ? (
        <form className="tarjeta formulario" onSubmit={guardar}>
          <h3>{editando ? `Editar cliente #${editando}` : 'Registrar cliente'}</h3>
          <div className="fila">
            <label>Nombre *<input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} maxLength={80} /></label>
            <label>Correo *<input type="email" value={form.correo} onChange={e => setForm({ ...form, correo: e.target.value })} maxLength={120} /></label>
          </div>
          <div className="fila">
            <label>Dirección<input value={form.direccion} onChange={e => setForm({ ...form, direccion: e.target.value })} maxLength={150} /></label>
            <label>Teléfono<input value={form.telefono} onChange={e => setForm({ ...form, telefono: e.target.value.replace(/\D/g, '') })} maxLength={10} placeholder="10 dígitos" /></label>
          </div>
          <div className="acciones">
            <button className="btn-primario">{editando ? 'Guardar cambios' : 'Registrar'}</button>
            {editando && <button type="button" className="btn-secundario" onClick={() => { setEditando(null); setForm(VACIO) }}>Cancelar</button>}
          </div>
        </form>
      ) : (
        <p className="ayuda">Tu rol (USUARIO) solo permite consultar clientes.</p>
      )}

      <table>
        <thead>
          <tr><th>Código</th><th>Nombre</th><th>Correo</th><th>Dirección</th><th>Teléfono</th>{admin && <th>Acciones</th>}</tr>
        </thead>
        <tbody>
          {clientes.map(c => (
            <tr key={c.codigo}>
              <td>{c.codigo}</td><td>{c.nombre}</td><td>{c.correo}</td><td>{c.direccion}</td><td>{c.telefono}</td>
              {admin && (
                <td className="acciones">
                  <button className="btn-secundario" onClick={() => editar(c)}>Editar</button>
                  <button className="btn-peligro" onClick={() => eliminar(c)}>Eliminar</button>
                </td>
              )}
            </tr>
          ))}
          {clientes.length === 0 && <tr><td colSpan={6} className="vacio">No hay clientes registrados</td></tr>}
        </tbody>
      </table>
    </section>
  )
}
