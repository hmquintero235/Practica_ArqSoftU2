import { useEffect, useState } from 'react'
import { Package, PackagePlus, Pencil, Trash2, Search, Lock } from 'lucide-react'
import { api, dinero } from '../api.js'
import { esAdmin } from '../auth.js'
import Mensaje from '../components/Mensaje.jsx'
import Modal from '../components/Modal.jsx'
import Confirmar from '../components/Confirmar.jsx'
import Encabezado from '../components/Encabezado.jsx'

const VACIO = { nombre: '', descripcion: '', precio: '', stock: '' }

// Validaciones del formulario (las mismas reglas que valida el backend)
function validar(form) {
  if (form.nombre.trim().length < 2 || form.nombre.trim().length > 20) return 'El nombre debe tener de 2 a 20 caracteres'
  if (form.descripcion.trim().length < 3) return 'La descripción debe tener al menos 3 caracteres'
  if (form.precio === '' || Number(form.precio) < 0) return 'El precio no puede ser negativo'
  if (form.stock === '' || !Number.isInteger(Number(form.stock)) || Number(form.stock) < 0) return 'El stock debe ser un entero mayor o igual a 0'
  return null
}

// Insignia de color según la cantidad disponible
function Stock({ cantidad }) {
  if (cantidad === 0) return <span className="insignia rojo">Agotado</span>
  if (cantidad <= 5) return <span className="insignia ambar">{cantidad} · Stock bajo</span>
  return <span className="insignia verde">{cantidad} disponibles</span>
}

export default function Productos({ sesion }) {
  const [productos, setProductos] = useState([])
  const [form, setForm] = useState(VACIO)
  const [editando, setEditando] = useState(null)
  const [abierto, setAbierto] = useState(false)
  const [aEliminar, setAEliminar] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [mensaje, setMensaje] = useState(null)
  const admin = esAdmin(sesion)

  const cargar = () =>
    api('/api/productos').then(setProductos).catch(e => setMensaje({ tipo: 'error', texto: e.message }))

  useEffect(() => { cargar() }, [])

  const filtrados = productos.filter(p =>
    `${p.nombre} ${p.descripcion ?? ''}`.toLowerCase().includes(busqueda.toLowerCase()))

  const nuevo = () => { setEditando(null); setForm(VACIO); setAbierto(true) }

  const editar = (p) => {
    setEditando(p.codigo)
    setForm({ nombre: p.nombre, descripcion: p.descripcion ?? '', precio: String(p.precio), stock: String(p.stock) })
    setAbierto(true)
  }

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
      setAbierto(false)
      cargar()
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error.message })
    }
  }

  const eliminar = async () => {
    try {
      await api(`/api/productos/${aEliminar.codigo}`, { method: 'DELETE' })
      setMensaje({ tipo: 'exito', texto: 'Producto eliminado correctamente' })
      cargar()
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error.message })
    }
    setAEliminar(null)
  }

  return (
    <section>
      <Mensaje mensaje={mensaje} onCerrar={() => setMensaje(null)} />
      <Encabezado icono={<Package size={26} />} color="verde" titulo="Productos"
        descripcion={`${productos.length} productos en inventario · servicio-producto (FastAPI + SQLite)`}>
        {admin && <button className="btn-primario" onClick={nuevo}><PackagePlus size={18} />Nuevo producto</button>}
      </Encabezado>

      {!admin && <div className="aviso-rol"><Lock size={18} />Con el rol USUARIO solo puedes consultar productos. Crear, editar y eliminar es exclusivo del ADMINISTRADOR.</div>}

      <div className="tarjeta">
        <div className="tarjeta-cabecera">
          <h3>Inventario</h3>
          <div className="buscador">
            <Search size={16} />
            <input placeholder="Buscar producto" value={busqueda} onChange={e => setBusqueda(e.target.value)} />
          </div>
        </div>
        <div className="tabla-contenedor">
          <table>
            <thead>
              <tr><th>Producto</th><th>Descripción</th><th className="derecha">Precio</th><th>Stock</th>{admin && <th className="derecha">Acciones</th>}</tr>
            </thead>
            <tbody>
              {filtrados.map(p => (
                <tr key={p.codigo}>
                  <td>
                    <div className="celda-persona">
                      <div className="icono-modulo verde icono-mini"><Package size={17} /></div>
                      <div><strong>{p.nombre}</strong><small>Código #{p.codigo}</small></div>
                    </div>
                  </td>
                  <td className="suave">{p.descripcion}</td>
                  <td className="derecha mono precio">{dinero(p.precio)}</td>
                  <td><Stock cantidad={p.stock} /></td>
                  {admin && (
                    <td>
                      <div className="acciones">
                        <button className="btn-icono" title="Editar" onClick={() => editar(p)}><Pencil size={17} /></button>
                        <button className="btn-icono peligro" title="Eliminar" onClick={() => setAEliminar(p)}><Trash2 size={17} /></button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
              {filtrados.length === 0 && (
                <tr><td colSpan={5} className="vacio">
                  <Package size={40} /><strong>{busqueda ? 'Sin resultados' : 'Aún no hay productos'}</strong>
                  {busqueda ? 'Prueba con otro término de búsqueda.' : admin ? 'Registra el primero con el botón "Nuevo producto".' : 'Cuando se registren aparecerán aquí.'}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {abierto && (
        <Modal
          titulo={editando ? `Editar producto #${editando}` : 'Registrar producto'}
          icono={editando ? <Pencil size={20} /> : <PackagePlus size={20} />}
          onCerrar={() => setAbierto(false)}
          pie={<>
            <button className="btn-secundario" onClick={() => setAbierto(false)}>Cancelar</button>
            <button className="btn-primario" form="form-producto">{editando ? 'Guardar cambios' : 'Registrar producto'}</button>
          </>}
        >
          <form id="form-producto" className="formulario" onSubmit={guardar}>
            <label className="completo">Nombre *<input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} maxLength={20} placeholder="Ej. Teclado" autoFocus /></label>
            <label className="completo">Descripción *<input value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} maxLength={100} placeholder="Ej. Teclado mecánico USB" /></label>
            <label>Precio (USD) *<input type="number" min="0" step="0.01" value={form.precio} onChange={e => setForm({ ...form, precio: e.target.value })} placeholder="0.00" /></label>
            <label>Stock *<input type="number" min="0" step="1" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} placeholder="0" />
              <span className="ayuda-campo">5 o menos se marca como stock bajo.</span>
            </label>
          </form>
        </Modal>
      )}

      {aEliminar && (
        <Confirmar titulo={`¿Eliminar ${aEliminar.nombre}?`} texto="Las facturas que ya usan este producto conservan su subtotal."
          onAceptar={eliminar} onCancelar={() => setAEliminar(null)} />
      )}
    </section>
  )
}
