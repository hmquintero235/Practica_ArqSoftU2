import { useState } from 'react'
import { Boxes, User, Lock, LogIn, ShieldCheck, Network, Gauge, CircleAlert } from 'lucide-react'
import { api } from '../api.js'
import { guardarSesion } from '../auth.js'

export default function Login() {
  const [form, setForm] = useState({ usuario: '', password: '' })
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)

  const enviar = async (e) => {
    e.preventDefault()
    if (form.usuario.trim().length < 3 || form.password.length < 6) {
      setError('Ingresa un usuario (mín. 3) y una contraseña (mín. 6)')
      return
    }
    setCargando(true)
    setError(null)
    try {
      const datos = await api('/api/auth/login', { method: 'POST', body: { usuario: form.usuario.trim(), password: form.password } })
      guardarSesion(datos)
      // Recarga la aplicación para que tome la nueva sesión
      window.location.assign('/inicio')
    } catch (error) {
      setError(error.message)
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="login">
      <section className="login-arte">
        <div className="marca">
          <div className="marca-icono"><Boxes size={22} /></div>
          <div><strong>FacturaNet</strong><small>Arquitectura de Software · ESPE</small></div>
        </div>

        <div>
          <h1>Gestiona clientes, productos y facturas en un solo lugar.</h1>
          <p>Aplicación web construida sobre una arquitectura de microservicios. Cada módulo funciona de forma independiente y se comunica a través de un API Gateway.</p>
          <div className="caracteristicas">
            <div className="caracteristica">
              <div className="icono-modulo"><Network size={20} /></div>
              <div><strong>4 microservicios</strong><span>Bun, FastAPI y NestJS detrás de Spring Cloud Gateway</span></div>
            </div>
            <div className="caracteristica">
              <div className="icono-modulo"><ShieldCheck size={20} /></div>
              <div><strong>Acceso seguro</strong><span>Tokens JWT y permisos por rol (ADMINISTRADOR / USUARIO)</span></div>
            </div>
            <div className="caracteristica">
              <div className="icono-modulo"><Gauge size={20} /></div>
              <div><strong>Cálculo automático</strong><span>Subtotales, IVA 15 % y total a pagar en cada factura</span></div>
            </div>
          </div>
        </div>

        <div className="login-pie">Laboratorio U2 · NRC 32828</div>
      </section>

      <section className="login-panel">
        <form className="login-form" onSubmit={enviar}>
          <div>
            <h2>Bienvenido 👋</h2>
            <p className="suave">Ingresa con tu cuenta para continuar</p>
          </div>

          {error && <div className="error-login" role="alert"><CircleAlert size={18} />{error}</div>}

          <label>Usuario
            <div className="campo-icono">
              <User size={18} />
              <input value={form.usuario} onChange={e => setForm({ ...form, usuario: e.target.value })} autoComplete="username" placeholder="Tu usuario" required />
            </div>
          </label>
          <label>Contraseña
            <div className="campo-icono">
              <Lock size={18} />
              <input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} autoComplete="current-password" placeholder="Tu contraseña" required />
            </div>
          </label>

          <button className="btn-primario" disabled={cargando}><LogIn size={18} />{cargando ? 'Ingresando...' : 'Iniciar sesión'}</button>

          <div className="login-roles">
            <div className="login-rol"><strong>ADMINISTRADOR</strong>Crea, edita y elimina registros</div>
            <div className="login-rol"><strong>USUARIO</strong>Consulta y registra facturas</div>
          </div>
        </form>
      </section>
    </div>
  )
}
