import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { cerrarSesion } from '../auth.js'

export default function Layout({ sesion }) {
  const navegar = useNavigate()

  const salir = () => {
    cerrarSesion()
    navegar('/login')
  }

  return (
    <div className="app">
      <header className="barra">
        <strong>Sistema de Facturación</strong>
        <nav>
          <NavLink to="/clientes">Clientes</NavLink>
          <NavLink to="/productos">Productos</NavLink>
          <NavLink to="/facturas">Facturas</NavLink>
        </nav>
        <div className="usuario">
          <span>{sesion.usuario}</span>
          <span className={`rol ${sesion.rol === 'ADMINISTRADOR' ? 'admin' : ''}`}>{sesion.rol}</span>
          <button className="btn-secundario" onClick={salir}>Salir</button>
        </div>
      </header>
      <main className="contenido">
        <Outlet />
      </main>
    </div>
  )
}
