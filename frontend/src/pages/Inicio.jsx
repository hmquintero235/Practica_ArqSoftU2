import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LayoutDashboard, Users, Package, ReceiptText, DollarSign, ArrowRight, Monitor, Shield, Server, Database, TriangleAlert, CircleCheck, CircleX } from 'lucide-react'
import { api, dinero } from '../api.js'
import { esAdmin } from '../auth.js'
import Encabezado from '../components/Encabezado.jsx'
import Mensaje from '../components/Mensaje.jsx'

// Panel de inicio: resumen de los tres microservicios y explicación del flujo
// [acción, soloAdministrador]
const PERMISOS = [
  ['Consultar clientes, productos y facturas', false],
  ['Registrar facturas', false],
  ['Agregar o cambiar productos de una factura', false],
  ['Crear, editar y eliminar clientes', true],
  ['Crear, editar y eliminar productos', true],
  ['Cambiar descuento o eliminar facturas', true]
]

export default function Inicio({ sesion }) {
  const [clientes, setClientes] = useState([])
  const [productos, setProductos] = useState([])
  const [facturas, setFacturas] = useState([])
  const [mensaje, setMensaje] = useState(null)

  useEffect(() => {
    const error = (e) => setMensaje({ tipo: 'error', texto: e.message })
    api('/api/clientes').then(setClientes).catch(error)
    api('/api/productos').then(setProductos).catch(error)
    api('/api/facturas').then(setFacturas).catch(error)
  }, [])

  const totalFacturado = facturas.reduce((s, f) => s + Number(f.total_a_pagar ?? 0), 0)
  const stockBajo = productos.filter(p => p.stock <= 5)
  const recientes = [...facturas].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))).slice(0, 5)
  const nombreCliente = (cod) => clientes.find(c => c.codigo === cod)?.nombre ?? `Cliente ${cod}`

  const tarjetas = [
    { etiqueta: 'Clientes', valor: clientes.length, nota: 'servicio-cliente · Neon', icono: <Users size={22} />, color: 'azul' },
    { etiqueta: 'Productos', valor: productos.length, nota: `${stockBajo.length} con stock bajo`, icono: <Package size={22} />, color: 'verde' },
    { etiqueta: 'Facturas', valor: facturas.length, nota: 'servicio-factura · MongoDB', icono: <ReceiptText size={22} />, color: 'morado' },
    { etiqueta: 'Total facturado', valor: dinero(totalFacturado), nota: 'Incluye IVA 15 %', icono: <DollarSign size={22} />, color: 'ambar' }
  ]

  return (
    <section>
      <Mensaje mensaje={mensaje} onCerrar={() => setMensaje(null)} />
      <Encabezado
        icono={<LayoutDashboard size={26} />} color="morado"
        titulo={`Hola, ${sesion.usuario}`}
        descripcion={esAdmin(sesion) ? 'Tienes acceso completo como ADMINISTRADOR.' : 'Puedes consultar información y registrar facturas.'}
      >
        <Link to="/facturas" className="btn-primario"><ReceiptText size={18} />Ir a facturar</Link>
      </Encabezado>

      <div className="estadisticas">
        {tarjetas.map(t => (
          <div className="tarjeta estadistica" key={t.etiqueta}>
            <div>
              <div className="etiqueta">{t.etiqueta}</div>
              <div className="valor mono">{t.valor}</div>
              <div className="nota">{t.nota}</div>
            </div>
            <div className={`icono-modulo ${t.color}`}>{t.icono}</div>
          </div>
        ))}
      </div>

      <div className="rejilla-2">
        <div className="tarjeta">
          <div className="tarjeta-cabecera">
            <h3><ReceiptText size={18} />Últimas facturas</h3>
            <Link to="/facturas" className="suave">Ver todas →</Link>
          </div>
          <div className="tabla-contenedor">
            <table>
              <thead><tr><th>Código</th><th>Cliente</th><th>Fecha</th><th className="derecha">Total</th></tr></thead>
              <tbody>
                {recientes.map(f => (
                  <tr key={f.codigo}>
                    <td><span className="codigo">{f.codigo}</span></td>
                    <td>{nombreCliente(f.cod_cliente)}</td>
                    <td className="suave">{String(f.fecha).slice(0, 10)}</td>
                    <td className="derecha mono"><b>{dinero(f.total_a_pagar)}</b></td>
                  </tr>
                ))}
                {recientes.length === 0 && <tr><td colSpan={4} className="vacio">Aún no hay facturas registradas</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="tarjeta">
          <div className="tarjeta-cabecera"><h3><TriangleAlert size={18} />Productos con stock bajo</h3></div>
          <div className="tabla-contenedor">
            <table>
              <tbody>
                {stockBajo.slice(0, 5).map(p => (
                  <tr key={p.codigo}>
                    <td><strong>{p.nombre}</strong><br /><small className="suave">{p.descripcion}</small></td>
                    <td className="derecha"><span className={`insignia ${p.stock === 0 ? 'rojo' : 'ambar'}`}>{p.stock} uds.</span></td>
                  </tr>
                ))}
                {stockBajo.length === 0 && <tr><td className="vacio">Todo el inventario está en buen nivel 👍</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="tarjeta tarjeta-permisos">
        <div className="tarjeta-cabecera"><h3>Tus permisos como {sesion.rol}</h3></div>
        <div className="tarjeta-cuerpo permisos">
          {PERMISOS.map(([accion, soloAdmin]) => {
            const puede = esAdmin(sesion) || !soloAdmin
            return (
              <div key={accion} className={`permiso ${puede ? 'si' : 'no'}`}>
                {puede ? <CircleCheck size={17} /> : <CircleX size={17} />}{accion}
              </div>
            )
          })}
        </div>
      </div>

      <div className="tarjeta">
        <div className="tarjeta-cabecera"><h3>¿Qué pasa cuando usas la aplicación?</h3></div>
        <div className="tarjeta-cuerpo">
          <div className="flujo">
            <div className="flujo-paso"><strong><Monitor size={16} />Frontend</strong><span>React servido por nginx en el puerto 8080</span></div>
            <div className="flujo-flecha"><ArrowRight size={18} /></div>
            <div className="flujo-paso"><strong><Shield size={16} />API Gateway</strong><span>Verifica el token JWT y el rol, luego reenvía</span></div>
            <div className="flujo-flecha"><ArrowRight size={18} /></div>
            <div className="flujo-paso"><strong><Server size={16} />Microservicio</strong><span>Cliente, producto o factura procesa la petición</span></div>
            <div className="flujo-flecha"><ArrowRight size={18} /></div>
            <div className="flujo-paso"><strong><Database size={16} />Base de datos</strong><span>Cada servicio tiene la suya: Neon, SQLite o MongoDB</span></div>
          </div>
        </div>
      </div>
    </section>
  )
}
