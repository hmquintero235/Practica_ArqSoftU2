import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Users, Package, ReceiptText, LogOut, Boxes, ChevronRight, ShieldCheck, Crown, Eye } from 'lucide-react'
import { cerrarSesion, esAdmin } from '../auth.js'

const MENU = [
  { ruta: '/inicio', nombre: 'Inicio', icono: LayoutDashboard },
  { ruta: '/clientes', nombre: 'Clientes', icono: Users, servicio: ':3001' },
  { ruta: '/productos', nombre: 'Productos', icono: Package, servicio: ':3002' },
  { ruta: '/facturas', nombre: 'Facturas', icono: ReceiptText, servicio: ':3003' }
]

export default function Layout({ sesion }) {
  const navegar = useNavigate()
  const { pathname } = useLocation()
  const actual = MENU.find(m => pathname.startsWith(m.ruta))
  const admin = esAdmin(sesion)

  const salir = () => {
    cerrarSesion()
    navegar('/login')
  }

  return (
    <div className={`app ${admin ? 'modo-admin' : 'modo-usuario'}`}>
      <aside className="lateral">
        <div className="marca">
          <div className="marca-icono"><Boxes size={22} /></div>
          <div>
            <strong>FacturaNet</strong>
            <small>{admin ? 'Panel de administración' : 'Panel de consulta'}</small>
          </div>
        </div>

        <div className="menu-titulo">Menú principal</div>
        <nav className="menu">
          {MENU.map(({ ruta, nombre, icono: Icono, servicio }) => (
            <NavLink key={ruta} to={ruta}>
              <Icono size={19} />{nombre}{servicio && <small>{servicio}</small>}
            </NavLink>
          ))}
        </nav>

        <div className="arquitectura-mini">
          <b>¿Cómo funciona?</b><br />
          Cada módulo es un microservicio independiente. El frontend solo habla con el <b>API Gateway</b>, que valida tu token antes de reenviar la petición.
        </div>

        <div className="perfil">
          <div className="avatar">{sesion.usuario.slice(0, 2)}</div>
          <div className="perfil-datos">
            <strong>{sesion.usuario}</strong>
            <span className={`insignia ${admin ? 'admin' : 'usuario'}`}>{sesion.rol}</span>
          </div>
          <button className="btn-salir" onClick={salir} title="Cerrar sesión" aria-label="Cerrar sesión"><LogOut size={18} /></button>
        </div>
      </aside>

      <div className="principal">
        <header className="superior">
          <div className="migas">
            FacturaNet <ChevronRight size={14} /> <b>{actual?.nombre ?? 'Inicio'}</b>
            <span className={`modo-chip ${admin ? 'admin' : 'usuario'}`}>
              {admin ? <><Crown size={13} /> Modo administrador</> : <><Eye size={13} /> Modo consulta</>}
            </span>
          </div>
          <div className="estado-api">
            <ShieldCheck size={16} /> Sesión protegida con JWT · <span className="punto" /> API Gateway :3000
          </div>
        </header>
        <main className="contenido">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
