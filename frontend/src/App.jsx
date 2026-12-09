import { Navigate, Route, Routes } from 'react-router-dom'
import { obtenerSesion } from './auth.js'
import Layout from './components/Layout.jsx'
import Login from './pages/Login.jsx'
import Inicio from './pages/Inicio.jsx'
import Clientes from './pages/Clientes.jsx'
import Productos from './pages/Productos.jsx'
import Facturas from './pages/Facturas.jsx'

// Solo deja entrar a las páginas si hay una sesión iniciada
function Protegida({ children }) {
  return obtenerSesion() ? children : <Navigate to="/login" replace />
}

export default function App() {
  const sesion = obtenerSesion()

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Protegida><Layout sesion={sesion} /></Protegida>}>
        <Route path="/inicio" element={<Inicio sesion={sesion} />} />
        <Route path="/clientes" element={<Clientes sesion={sesion} />} />
        <Route path="/productos" element={<Productos sesion={sesion} />} />
        <Route path="/facturas" element={<Facturas sesion={sesion} />} />
      </Route>
      <Route path="*" element={<Navigate to="/inicio" replace />} />
    </Routes>
  )
}
