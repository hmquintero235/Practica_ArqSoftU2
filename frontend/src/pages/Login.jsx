import { useState } from 'react'
import { api } from '../api.js'
import { guardarSesion } from '../auth.js'
import Mensaje from '../components/Mensaje.jsx'

export default function Login() {
  const [form, setForm] = useState({ usuario: '', password: '' })
  const [mensaje, setMensaje] = useState(null)
  const [cargando, setCargando] = useState(false)

  const enviar = async (e) => {
    e.preventDefault()
    if (form.usuario.trim().length < 3 || form.password.length < 6) {
      setMensaje({ tipo: 'error', texto: 'Ingresa un usuario (mín. 3) y una contraseña (mín. 6)' })
      return
    }
    setCargando(true)
    try {
      const datos = await api('/api/auth/login', { method: 'POST', body: { usuario: form.usuario.trim(), password: form.password } })
      guardarSesion(datos)
      // Recarga la aplicación para que tome la nueva sesión
      window.location.assign('/facturas')
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error.message })
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="login">
      <form className="tarjeta" onSubmit={enviar}>
        <h1>Iniciar sesión</h1>
        <p className="ayuda">Sistema de Clientes, Productos y Facturas</p>
        <Mensaje mensaje={mensaje} onCerrar={() => setMensaje(null)} />
        <label>Usuario
          <input value={form.usuario} onChange={e => setForm({ ...form, usuario: e.target.value })} autoComplete="username" required />
        </label>
        <label>Contraseña
          <input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} autoComplete="current-password" required />
        </label>
        <button className="btn-primario" disabled={cargando}>{cargando ? 'Ingresando...' : 'Ingresar'}</button>
      </form>
    </div>
  )
}
