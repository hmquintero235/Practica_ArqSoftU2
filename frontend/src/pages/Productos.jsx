import { useEffect, useState } from 'react'
import { api, dinero } from '../api.js'
import { esAdmin } from '../auth.js'
import Mensaje from '../components/Mensaje.jsx'

const VACIO = { nombre: '', descripcion: '', precio: '', stock: '' }

// Validaciones del formulario (las mismas reglas que valida el backend)
function validar(form) {
  if (form.nombre.trim().length < 2 || form.nombre.trim().length > 20) return 'El nombre debe tener de 2 a 20 caracteres'
  if (form.descripcion.trim().length < 3) return 'La descripción debe tener al menos 3 caracteres'
  if (form.precio === '' || Number(form.precio) < 0) return 'El precio no puede ser negativo'
  if (form.stock === '' || !Number.isInteger(Number(form.stock)) || Number(form.stock) < 0) return 'El stock debe ser un entero mayor o igual a 0'
  return null
}

export default function Productos({ sesion }) {
  const [productos, setProductos] = useState([])
  const [form, setForm] = useState(VACIO)
  const [editando, setEditando] = useState(null)
  const [mensaje, setMensaje] = useState(null)
  const admin = esAdmin(sesion)

  const cargar = () =>
    api('/api/productos').then(setProductos).catch(e => setMensaje({ tipo: 'error', texto: e.message }))

  useEffect(() => { cargar() }, [])

  const guardar = async (e) => {
    e.preventDefault()
    const error = validar(form)
    if (error) return setMensaje({ tipo: 'error', texto: error })

    const datos = {
      nombre: form.nombre.trim(),
      descripcion: form.descripcion.trim(),
      precio: Number(form.precio),
      stock: Number(form.stock)
    }
    try {
      if (editando) {
        await api(`/api/productos/${editando}`, { method: 'PATCH', body: datos })
        setMensaje({ tipo: 'exito', texto: 'Producto actualizado correctamente' })
      } else {
        await api('/api/productos', { method: 'POST', body: datos })
        setMensaje({ tipo: 'exito', texto: 'Producto registrado correctamente' })
      }
      setForm(VACIO)
      setEditando(null)
      cargar()
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error.message })
    }
  }

  const editar = (p) => {
    setEditando(p.codigo)
    setForm({ nombre: p.nombre, descripcion: p.descripcion ?? '', precio: String(p.precio), stock: String(p.stock) })
  }

  const eliminar = async (p) => {
    if (!window.confirm(`¿Eliminar el producto ${p.nombre}?`)) return
    try {
      await api(`/api/productos/${p.codigo}`, { method: 'DELETE' })
      setMensaje({ tipo: 'exito', texto: 'Producto eliminado correctamente' })
      cargar()
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error.message })
    }
  }

  return (
    <section>
      <h2>Productos</h2>
      <Mensaje mensaje={mensaje} onCerrar={() => setMensaje(null)} />

      {admin ? (
        <form className="tarjeta formulario" onSubmit={guardar}>
          <h3>{editando ? `Editar producto #${editando}` : 'Registrar producto'}</h3>
          <div className="fila">
            <label>Nombre *<input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} maxLength={20} /></label>
            <label>Descripción *<input value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} maxLength={100} /></label>
          </div>
          <div className="fila">
            <label>Precio *<input type="number" min="0" step="0.01" value={form.precio} onChange={e => setForm({ ...form, precio: e.target.value })} /></label>
            <label>Stock *<input type="number" min="0" step="1" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} /></label>
          </div>
          <div className="acciones">
            <button className="btn-primario">{editando ? 'Guardar cambios' : 'Registrar'}</button>
            {editando && <button type="button" className="btn-secundario" onClick={() => { setEditando(null); setForm(VACIO) }}>Cancelar</button>}
          </div>
        </form>
      ) : (
        <p className="ayuda">Tu rol (USUARIO) solo permite consultar productos.</p>
      )}

      <table>
        <thead>
          <tr><th>Código</th><th>Nombre</th><th>Descripción</th><th>Precio</th><th>Stock</th>{admin && <th>Acciones</th>}</tr>
        </thead>
        <tbody>
          {productos.map(p => (
            <tr key={p.codigo}>
              <td>{p.codigo}</td><td>{p.nombre}</td><td>{p.descripcion}</td><td>{dinero(p.precio)}</td><td>{p.stock}</td>
              {admin && (
                <td className="acciones">
                  <button className="btn-secundario" onClick={() => editar(p)}>Editar</button>
                  <button className="btn-peligro" onClick={() => eliminar(p)}>Eliminar</button>
                </td>
              )}
            </tr>
          ))}
          {productos.length === 0 && <tr><td colSpan={6} className="vacio">No hay productos registrados</td></tr>}
        </tbody>
      </table>
    </section>
  )
}
