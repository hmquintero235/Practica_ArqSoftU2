import { useState } from 'react'
import { ReceiptText, Plus, Pencil, Trash2, Check, X, Calendar, User, Package, Lock } from 'lucide-react'
import { api, dinero } from '../api.js'
import Modal from './Modal.jsx'

// Muestra el detalle de una factura y permite agregar, modificar y eliminar sus detalles
export default function DetalleFactura({ factura, clientes, productos, admin, onCambio, onError, onCerrar }) {
  const [linea, setLinea] = useState({ cod_producto: '', cantidad: '1' })
  const [editando, setEditando] = useState(null)      // { codigo, cantidad } del detalle en edición
  const [descuento, setDescuento] = useState(null)    // valor del descuento en edición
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

  const guardarCantidad = () => {
    const cantidad = Number(editando.cantidad)
    if (!Number.isInteger(cantidad) || cantidad < 1) return onError('La cantidad debe ser un entero mayor a cero')
    ejecutar(() => api(`/api/facturas/${factura.codigo}/detalles/${editando.codigo}`, { method: 'PATCH', body: { cantidad } }), 'Detalle actualizado')
    setEditando(null)
  }

  const quitar = (d) =>
    ejecutar(() => api(`/api/facturas/${factura.codigo}/detalles/${d.codigo}`, { method: 'DELETE' }), 'Detalle eliminado')

  const guardarDescuento = () => {
    const valor = Number(descuento)
    if (!Number.isFinite(valor) || valor < 0) return onError('El descuento debe ser un número mayor o igual a 0')
    ejecutar(() => api(`/api/facturas/${factura.codigo}`, { method: 'PATCH', body: { descuento: valor } }), 'Descuento actualizado')
    setDescuento(null)
  }

  return (
    <Modal titulo={<>Factura <span className="codigo">{factura.codigo}</span></>} icono={<ReceiptText size={20} />} grande onCerrar={onCerrar}>
      <div className="datos-factura">
        <div className="dato"><small><Calendar size={13} /> Fecha</small><strong>{String(factura.fecha).slice(0, 10)}</strong></div>
        <div className="dato"><small><User size={13} /> Cliente</small><strong>{cliente ? cliente.nombre : `Cliente ${factura.cod_cliente}`}</strong></div>
        <div className="dato"><small><Package size={13} /> Productos</small><strong>{factura.detalles_factura.length}</strong></div>
      </div>

      <div className="factura-rejilla">
        <div>
          <p className="seccion-titulo">Detalle de productos</p>
          <div className="lineas">
            <table>
              <thead><tr><th>#</th><th>Producto</th><th className="derecha">Cantidad</th><th className="derecha">Subtotal</th><th></th></tr></thead>
              <tbody>
                {factura.detalles_factura.map(d => (
                  <tr key={d.codigo}>
                    <td className="suave">{d.codigo}</td>
                    <td><strong>{nombreDe(d.cod_producto)}</strong></td>
                    <td className="derecha">
                      {editando?.codigo === d.codigo ? (
                        <div className="editar-cantidad">
                          <input type="number" min="1" value={editando.cantidad} onChange={e => setEditando({ ...editando, cantidad: e.target.value })} autoFocus />
                          <button className="btn-icono" title="Guardar" onClick={guardarCantidad}><Check size={16} /></button>
                          <button className="btn-icono" title="Cancelar" onClick={() => setEditando(null)}><X size={16} /></button>
                        </div>
                      ) : <span className="mono">{d.cantidad}</span>}
                    </td>
                    <td className="derecha mono"><b>{dinero(d.subtotal)}</b></td>
                    <td>
                      <div className="acciones">
                        <button className="btn-icono" title="Cambiar cantidad" onClick={() => setEditando({ codigo: d.codigo, cantidad: String(d.cantidad) })}><Pencil size={16} /></button>
                        <button className="btn-icono peligro" title="Eliminar detalle" onClick={() => quitar(d)}><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {factura.detalles_factura.length === 0 && <tr><td colSpan={5} className="vacio">La factura no tiene detalles</td></tr>}
              </tbody>
            </table>
          </div>

          <p className="seccion-titulo separado">Agregar producto a la factura</p>
          <div className="agregar-linea">
            <label>Producto
              <select value={linea.cod_producto} onChange={e => setLinea({ ...linea, cod_producto: e.target.value })}>
                <option value="">Selecciona un producto</option>
                {productos.map(p => <option key={p.codigo} value={p.codigo}>{p.nombre} — {dinero(p.precio)}</option>)}
              </select>
            </label>
            <label>Cantidad<input type="number" min="1" value={linea.cantidad} onChange={e => setLinea({ ...linea, cantidad: e.target.value })} /></label>
            <button className="btn-secundario" onClick={agregar}><Plus size={16} />Agregar</button>
          </div>
        </div>

        <aside className="resumen">
          <h4>Totales</h4>
          <div className="linea-total"><span>Subtotal</span><b className="mono">{dinero(factura.total)}</b></div>
          <div className="linea-total"><span>IVA 15 %</span><b className="mono">{dinero(factura.iva)}</b></div>
          <div className="linea-total"><span>Descuento</span>
            {descuento !== null ? (
              <span className="editar-cantidad">
                <input type="number" min="0" step="0.01" value={descuento} onChange={e => setDescuento(e.target.value)} autoFocus />
                <button className="btn-icono" title="Guardar" onClick={guardarDescuento}><Check size={16} /></button>
              </span>
            ) : (
              <b className="mono">
                {dinero(factura.descuento)}
                {admin && <button className="btn-icono" title="Cambiar descuento" onClick={() => setDescuento(String(factura.descuento))}><Pencil size={14} /></button>}
              </b>
            )}
          </div>
          <hr />
          <span>Total a pagar</span>
          <div className="gran-total mono">{dinero(factura.total_a_pagar)}</div>
          {!admin && <p className="nota"><Lock size={12} /> Solo el ADMINISTRADOR puede cambiar el descuento o eliminar la factura.</p>}
        </aside>
      </div>
    </Modal>
  )
}
