import { useState } from 'react'
import { ReceiptText, Plus, Trash2, Calculator, ShoppingCart } from 'lucide-react'
import { api, dinero } from '../api.js'
import Modal from './Modal.jsx'

const IVA = 0.15
const redondear = (v) => Math.round(v * 100) / 100
// Fecha de hoy en hora local (formato AAAA-MM-DD)
const hoy = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)

// Módulo de facturación: seleccionar cliente, agregar productos y cantidades.
// Los valores se calculan en pantalla y el backend los vuelve a calcular con los precios reales.
export default function NuevaFactura({ clientes, productos, onGuardada, onError, onCerrar }) {
  const [form, setForm] = useState({ codigo: '', fecha: hoy(), cod_cliente: '', descuento: '0' })
  const [lineas, setLineas] = useState([])
  const [linea, setLinea] = useState({ cod_producto: '', cantidad: '1' })

  const precioDe = (cod) => productos.find(p => p.codigo === Number(cod))?.precio ?? 0
  const nombreDe = (cod) => productos.find(p => p.codigo === Number(cod))?.nombre ?? cod

  const total = redondear(lineas.reduce((s, l) => s + precioDe(l.cod_producto) * l.cantidad, 0))
  const iva = redondear(total * IVA)
  const descuento = Number(form.descuento) || 0
  const totalPagar = redondear(total + iva - descuento)

  const agregarLinea = () => {
    const cantidad = Number(linea.cantidad)
    if (!linea.cod_producto) return onError('Selecciona un producto')
    if (!Number.isInteger(cantidad) || cantidad < 1) return onError('La cantidad debe ser un entero mayor a cero')

    const existente = lineas.find(l => l.cod_producto === Number(linea.cod_producto))
    if (existente) {
      setLineas(lineas.map(l => l === existente ? { ...l, cantidad: l.cantidad + cantidad } : l))
    } else {
      setLineas([...lineas, { codigo: lineas.length ? Math.max(...lineas.map(l => l.codigo)) + 1 : 1, cod_producto: Number(linea.cod_producto), cantidad }])
    }
    setLinea({ cod_producto: '', cantidad: '1' })
  }

  const guardar = async (e) => {
    e.preventDefault()
    if (!/^[A-Za-z0-9-]{1,20}$/.test(form.codigo)) return onError('El código solo puede tener letras, números y guiones (máx. 20)')
    if (!form.cod_cliente) return onError('Selecciona un cliente')
    if (lineas.length === 0) return onError('Agrega al menos un producto')
    if (descuento < 0) return onError('El descuento no puede ser negativo')
    if (totalPagar < 0) return onError('El descuento no puede ser mayor al total')

    try {
      await api('/api/facturas', {
        method: 'POST',
        body: {
          codigo: form.codigo,
          fecha: form.fecha,
          cod_cliente: Number(form.cod_cliente),
          descuento,
          detalles_factura: lineas
        }
      })
      onGuardada('Factura registrada correctamente')
    } catch (error) {
      onError(error.message)
    }
  }

  return (
    <Modal titulo="Nueva factura" icono={<ReceiptText size={20} />} grande onCerrar={onCerrar}>
      <form className="factura-rejilla" onSubmit={guardar}>
        <div>
          <p className="seccion-titulo"><span className="numero">1</span>Datos de la factura</p>
          <div className="formulario">
            <label>Código *<input value={form.codigo} onChange={e => setForm({ ...form, codigo: e.target.value })} placeholder="F-001" maxLength={20} autoFocus /></label>
            <label>Fecha *<input type="date" value={form.fecha} onChange={e => setForm({ ...form, fecha: e.target.value })} /></label>
            <label className="completo">Cliente *
              <select value={form.cod_cliente} onChange={e => setForm({ ...form, cod_cliente: e.target.value })}>
                <option value="">Selecciona un cliente</option>
                {clientes.map(c => <option key={c.codigo} value={c.codigo}>{c.nombre} · {c.correo}</option>)}
              </select>
            </label>
          </div>

          <p className="seccion-titulo separado"><span className="numero">2</span>Productos</p>
          <div className="agregar-linea">
            <label>Producto
              <select value={linea.cod_producto} onChange={e => setLinea({ ...linea, cod_producto: e.target.value })}>
                <option value="">Selecciona un producto</option>
                {productos.map(p => <option key={p.codigo} value={p.codigo}>{p.nombre} — {dinero(p.precio)}</option>)}
              </select>
            </label>
            <label>Cantidad<input type="number" min="1" step="1" value={linea.cantidad} onChange={e => setLinea({ ...linea, cantidad: e.target.value })} /></label>
            <button type="button" className="btn-secundario" onClick={agregarLinea}><Plus size={16} />Agregar</button>
          </div>

          <div className="lineas">
            <table>
              <thead><tr><th>Producto</th><th className="derecha">Precio</th><th className="derecha">Cant.</th><th className="derecha">Subtotal</th><th></th></tr></thead>
              <tbody>
                {lineas.map(l => (
                  <tr key={l.codigo}>
                    <td><strong>{nombreDe(l.cod_producto)}</strong></td>
                    <td className="derecha mono">{dinero(precioDe(l.cod_producto))}</td>
                    <td className="derecha mono">{l.cantidad}</td>
                    <td className="derecha mono"><b>{dinero(precioDe(l.cod_producto) * l.cantidad)}</b></td>
                    <td className="derecha"><button type="button" className="btn-icono peligro" title="Quitar" onClick={() => setLineas(lineas.filter(x => x !== l))}><Trash2 size={16} /></button></td>
                  </tr>
                ))}
                {lineas.length === 0 && (
                  <tr><td colSpan={5} className="vacio"><ShoppingCart size={32} /><strong>Sin productos</strong>Elige un producto y su cantidad, luego presiona "Agregar".</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="resumen">
          <h4><Calculator size={18} />Resumen</h4>
          <div className="linea-total"><span>Subtotal ({lineas.length} {lineas.length === 1 ? 'producto' : 'productos'})</span><b className="mono">{dinero(total)}</b></div>
          <div className="linea-total"><span>IVA 15 %</span><b className="mono">{dinero(iva)}</b></div>
          <div className="linea-total"><span>Descuento</span>
            <input type="number" min="0" step="0.01" value={form.descuento} onChange={e => setForm({ ...form, descuento: e.target.value })} />
          </div>
          <hr />
          <span>Total a pagar</span>
          <div className="gran-total mono">{dinero(totalPagar)}</div>
          <button className="btn-primario"><ReceiptText size={18} />Registrar factura</button>
          <p className="nota">Este cálculo es una vista previa. El servicio de facturas vuelve a calcular todo con los precios reales del servicio de productos.</p>
        </aside>
      </form>
    </Modal>
  )
}
