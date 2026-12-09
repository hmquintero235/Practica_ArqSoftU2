import { useEffect, useState } from 'react'
import { ReceiptText, FilePlus2, Eye, Trash2, Search, DollarSign, FileText } from 'lucide-react'
import { api, dinero } from '../api.js'
import { esAdmin } from '../auth.js'
import Mensaje from '../components/Mensaje.jsx'
import Confirmar from '../components/Confirmar.jsx'
import Encabezado from '../components/Encabezado.jsx'
import NuevaFactura from '../components/NuevaFactura.jsx'
import DetalleFactura from '../components/DetalleFactura.jsx'

export default function Facturas({ sesion }) {
  const [facturas, setFacturas] = useState([])
  const [clientes, setClientes] = useState([])
  const [productos, setProductos] = useState([])
  const [seleccionada, setSeleccionada] = useState(null)
  const [creando, setCreando] = useState(false)
  const [aEliminar, setAEliminar] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [mensaje, setMensaje] = useState(null)
  const admin = esAdmin(sesion)

  const error = (texto) => setMensaje({ tipo: 'error', texto })
  const exito = (texto) => setMensaje({ tipo: 'exito', texto })

  const cargar = () =>
    api('/api/facturas').then(setFacturas).catch(e => error(e.message))

  useEffect(() => {
    cargar()
    api('/api/clientes').then(setClientes).catch(e => error(e.message))
    api('/api/productos').then(setProductos).catch(e => error(e.message))
  }, [])

  const nombreCliente = (cod) => clientes.find(c => c.codigo === cod)?.nombre ?? `Cliente ${cod}`
  const totalFacturado = facturas.reduce((s, f) => s + Number(f.total_a_pagar ?? 0), 0)

  const filtradas = facturas.filter(f =>
    `${f.codigo} ${nombreCliente(f.cod_cliente)}`.toLowerCase().includes(busqueda.toLowerCase()))

  const ver = async (codigo) => {
    try {
      setSeleccionada(await api(`/api/facturas/${codigo}`))
    } catch (e) {
      error(e.message)
    }
  }

  const eliminar = async () => {
    try {
      await api(`/api/facturas/${aEliminar.codigo}`, { method: 'DELETE' })
      exito('Factura eliminada correctamente')
      cargar()
    } catch (e) {
      error(e.message)
    }
    setAEliminar(null)
  }

  return (
    <section>
      <Mensaje mensaje={mensaje} onCerrar={() => setMensaje(null)} />
      <Encabezado icono={<ReceiptText size={26} />} color="morado" titulo="Facturas"
        descripcion="servicio-factura (NestJS + Prisma + MongoDB) · consulta precios y clientes en los otros servicios">
        <button className="btn-primario" onClick={() => setCreando(true)}><FilePlus2 size={18} />Nueva factura</button>
      </Encabezado>

      <div className="estadisticas">
        <div className="tarjeta estadistica">
          <div><div className="etiqueta">Facturas emitidas</div><div className="valor mono">{facturas.length}</div></div>
          <div className="icono-modulo morado"><FileText size={22} /></div>
        </div>
        <div className="tarjeta estadistica">
          <div><div className="etiqueta">Total facturado</div><div className="valor mono">{dinero(totalFacturado)}</div></div>
          <div className="icono-modulo ambar"><DollarSign size={22} /></div>
        </div>
      </div>

      <div className="tarjeta">
        <div className="tarjeta-cabecera">
          <h3>Facturas registradas</h3>
          <div className="buscador">
            <Search size={16} />
            <input placeholder="Buscar por código o cliente" value={busqueda} onChange={e => setBusqueda(e.target.value)} />
          </div>
        </div>
        <div className="tabla-contenedor">
          <table>
            <thead>
              <tr><th>Código</th><th>Cliente</th><th>Fecha</th><th>Productos</th><th className="derecha">IVA</th><th className="derecha">Total a pagar</th><th className="derecha">Acciones</th></tr>
            </thead>
            <tbody>
              {filtradas.map(f => (
                <tr key={f.codigo}>
                  <td><span className="codigo">{f.codigo}</span></td>
                  <td>
                    <div className="celda-persona">
                      <div className="avatar">{nombreCliente(f.cod_cliente).slice(0, 2)}</div>
                      <strong>{nombreCliente(f.cod_cliente)}</strong>
                    </div>
                  </td>
                  <td className="suave">{String(f.fecha).slice(0, 10)}</td>
                  <td><span className="insignia morado">{f.detalles_factura?.length ?? 0} {(f.detalles_factura?.length ?? 0) === 1 ? 'producto' : 'productos'}</span></td>
                  <td className="derecha mono suave">{dinero(f.iva)}</td>
                  <td className="derecha mono precio">{dinero(f.total_a_pagar)}</td>
                  <td>
                    <div className="acciones">
                      <button className="btn-icono" title="Ver detalle" onClick={() => ver(f.codigo)}><Eye size={17} /></button>
                      {admin && <button className="btn-icono peligro" title="Eliminar" onClick={() => setAEliminar(f)}><Trash2 size={17} /></button>}
                    </div>
                  </td>
                </tr>
              ))}
              {filtradas.length === 0 && (
                <tr><td colSpan={7} className="vacio">
                  <ReceiptText size={40} /><strong>{busqueda ? 'Sin resultados' : 'Aún no hay facturas'}</strong>
                  {busqueda ? 'Prueba con otro término de búsqueda.' : 'Crea la primera con el botón "Nueva factura".'}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {creando && (
        <NuevaFactura
          clientes={clientes}
          productos={productos}
          onGuardada={(texto) => { exito(texto); setCreando(false); cargar() }}
          onError={error}
          onCerrar={() => setCreando(false)}
        />
      )}

      {seleccionada && (
        <DetalleFactura
          factura={seleccionada}
          clientes={clientes}
          productos={productos}
          admin={admin}
          onCambio={(texto, actualizada) => { exito(texto); setSeleccionada(actualizada); cargar() }}
          onError={error}
          onCerrar={() => setSeleccionada(null)}
        />
      )}

      {aEliminar && (
        <Confirmar titulo={`¿Eliminar la factura ${aEliminar.codigo}?`} texto="Se eliminará junto con todos sus detalles."
          onAceptar={eliminar} onCancelar={() => setAEliminar(null)} />
      )}
    </section>
  )
}
