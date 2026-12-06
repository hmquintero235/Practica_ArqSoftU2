import { useEffect, useState } from 'react'
import { api, dinero } from '../api.js'
import { esAdmin } from '../auth.js'
import Mensaje from '../components/Mensaje.jsx'
import NuevaFactura from '../components/NuevaFactura.jsx'
import DetalleFactura from '../components/DetalleFactura.jsx'

export default function Facturas({ sesion }) {
  const [facturas, setFacturas] = useState([])
  const [clientes, setClientes] = useState([])
  const [productos, setProductos] = useState([])
  const [seleccionada, setSeleccionada] = useState(null)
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

  const nombreCliente = (cod) => clientes.find(c => c.codigo === cod)?.nombre ?? cod

  const ver = async (codigo) => {
    try {
      setSeleccionada(await api(`/api/facturas/${codigo}`))
    } catch (e) {
      error(e.message)
    }
  }

  const cambiarDescuento = async (f) => {
    const valor = window.prompt(`Nuevo descuento para la factura ${f.codigo}`, f.descuento)
    if (valor === null) return
    const descuento = Number(valor)
    if (!Number.isFinite(descuento) || descuento < 0) return error('El descuento debe ser un número mayor o igual a 0')
    try {
      await api(`/api/facturas/${f.codigo}`, { method: 'PATCH', body: { descuento } })
      exito('Factura actualizada correctamente')
      cargar()
    } catch (e) {
      error(e.message)
    }
  }

  const eliminar = async (f) => {
    if (!window.confirm(`¿Eliminar la factura ${f.codigo}?`)) return
    try {
      await api(`/api/facturas/${f.codigo}`, { method: 'DELETE' })
      exito('Factura eliminada correctamente')
      if (seleccionada?.codigo === f.codigo) setSeleccionada(null)
      cargar()
    } catch (e) {
      error(e.message)
    }
  }

  return (
    <section>
      <h2>Facturas</h2>
      <Mensaje mensaje={mensaje} onCerrar={() => setMensaje(null)} />

      <NuevaFactura
        clientes={clientes}
        productos={productos}
        onGuardada={(texto) => { exito(texto); cargar() }}
        onError={error}
      />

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

      <h3>Facturas registradas</h3>
      <table>
        <thead>
          <tr><th>Código</th><th>Fecha</th><th>Cliente</th><th>Productos</th><th>Total a pagar</th><th>Acciones</th></tr>
        </thead>
        <tbody>
          {facturas.map(f => (
            <tr key={f.codigo}>
              <td>{f.codigo}</td>
              <td>{String(f.fecha).slice(0, 10)}</td>
              <td>{nombreCliente(f.cod_cliente)}</td>
              <td>{f.detalles_factura?.length ?? 0}</td>
              <td>{dinero(f.total_a_pagar)}</td>
              <td className="acciones">
                <button className="btn-secundario" onClick={() => ver(f.codigo)}>Ver detalle</button>
                {admin && <button className="btn-secundario" onClick={() => cambiarDescuento(f)}>Descuento</button>}
                {admin && <button className="btn-peligro" onClick={() => eliminar(f)}>Eliminar</button>}
              </td>
            </tr>
          ))}
          {facturas.length === 0 && <tr><td colSpan={6} className="vacio">No hay facturas registradas</td></tr>}
        </tbody>
      </table>
    </section>
  )
}
