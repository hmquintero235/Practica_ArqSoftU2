import { useState } from 'react'
import { api, dinero } from '../api.js'

// Muestra el detalle de una factura y permite agregar, modificar y eliminar sus detalles
export default function DetalleFactura({ factura, clientes, productos, admin, onCambio, onError, onCerrar }) {
  const [linea, setLinea] = useState({ cod_producto: '', cantidad: '1' })
  const cliente = clientes.find(c => c.codigo === factura.cod_cliente)
  const nombreDe = (cod) => productos.find(p => p.codigo === cod)?.nombre ?? `Producto ${cod}`

  const ejecutar = async (accion, exito) => {
    try {
      const actualizada = await accion()
      onCambio(exito, actualizada)
    } catch (error) {
      onError(error.message)
    }
  }

  const agregar = () => {
    const cantidad = Number(linea.cantidad)
    if (!linea.cod_producto) return onError('Selecciona un producto')
    if (!Number.isInteger(cantidad) || cantidad < 1) return onError('La cantidad debe ser un entero mayor a cero')
    const codigo = factura.detalles_factura.length ? Math.max(...factura.detalles_factura.map(d => d.codigo)) + 1 : 1
    ejecutar(() => api(`/api/facturas/${factura.codigo}/detalles`, {
      method: 'POST', body: { codigo, cod_producto: Number(linea.cod_producto), cantidad }
    }), 'Detalle agregado')
    setLinea({ cod_producto: '', cantidad: '1' })
  }

  const cambiarCantidad = (d) => {
    const valor = window.prompt(`Nueva cantidad para ${nombreDe(d.cod_producto)}`, d.cantidad)
    if (valor === null) return
    const cantidad = Number(valor)
    if (!Number.isInteger(cantidad) || cantidad < 1) return onError('La cantidad debe ser un entero mayor a cero')
    ejecutar(() => api(`/api/facturas/${factura.codigo}/detalles/${d.codigo}`, { method: 'PATCH', body: { cantidad } }), 'Detalle actualizado')
  }

  const quitar = (d) => {
    if (!window.confirm('¿Eliminar este detalle?')) return
    ejecutar(() => api(`/api/facturas/${factura.codigo}/detalles/${d.codigo}`, { method: 'DELETE' }), 'Detalle eliminado')
  }

  return (
    <div className="tarjeta">
      <div className="cabecera-detalle">
        <h3>Factura {factura.codigo}</h3>
        <button className="btn-secundario" onClick={onCerrar}>Cerrar</button>
      </div>
      <p><b>Fecha:</b> {String(factura.fecha).slice(0, 10)} · <b>Cliente:</b> {cliente ? `${cliente.codigo} - ${cliente.nombre}` : factura.cod_cliente}</p>

      <table>
        <thead><tr><th>#</th><th>Producto</th><th>Cantidad</th><th>Subtotal</th><th>Acciones</th></tr></thead>
        <tbody>
          {factura.detalles_factura.map(d => (
            <tr key={d.codigo}>
              <td>{d.codigo}</td><td>{nombreDe(d.cod_producto)}</td><td>{d.cantidad}</td><td>{dinero(d.subtotal)}</td>
              <td className="acciones">
                <button className="btn-secundario" onClick={() => cambiarCantidad(d)}>Cantidad</button>
                <button className="btn-peligro" onClick={() => quitar(d)}>Eliminar</button>
              </td>
            </tr>
          ))}
          {factura.detalles_factura.length === 0 && <tr><td colSpan={5} className="vacio">La factura no tiene detalles</td></tr>}
        </tbody>
      </table>

      <div className="fila agregar">
        <label>Producto
          <select value={linea.cod_producto} onChange={e => setLinea({ ...linea, cod_producto: e.target.value })}>
            <option value="">-- Selecciona --</option>
            {productos.map(p => <option key={p.codigo} value={p.codigo}>{p.nombre} ({dinero(p.precio)})</option>)}
          </select>
        </label>
        <label>Cantidad<input type="number" min="1" value={linea.cantidad} onChange={e => setLinea({ ...linea, cantidad: e.target.value })} /></label>
        <button className="btn-secundario" onClick={agregar}>Agregar detalle</button>
      </div>

      <div className="totales">
        <span>Total: <b>{dinero(factura.total)}</b></span>
        <span>IVA: <b>{dinero(factura.iva)}</b></span>
        <span>Descuento: <b>{dinero(factura.descuento)}</b></span>
        <span className="pagar">Total a pagar: <b>{dinero(factura.total_a_pagar)}</b></span>
      </div>
      {!admin && <p className="ayuda">Solo el ADMINISTRADOR puede modificar el descuento o eliminar la factura.</p>}
    </div>
  )
}
