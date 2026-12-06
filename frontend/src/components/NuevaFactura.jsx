import { useState } from 'react'
import { api, dinero } from '../api.js'

const IVA = 0.15
const redondear = (v) => Math.round(v * 100) / 100
// Fecha de hoy en hora local (formato AAAA-MM-DD)
const hoy = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)

// Módulo de facturación: seleccionar cliente, agregar productos y cantidades.
// Los valores se calculan en pantalla y el backend los vuelve a calcular con los precios reales.
export default function NuevaFactura({ clientes, productos, onGuardada, onError }) {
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
      setForm({ codigo: '', fecha: hoy(), cod_cliente: '', descuento: '0' })
      setLineas([])
      onGuardada('Factura registrada correctamente')
    } catch (error) {
      onError(error.message)
    }
  }

  return (
    <form className="tarjeta formulario" onSubmit={guardar}>
      <h3>Nueva factura</h3>
      <div className="fila">
        <label>Código *<input value={form.codigo} onChange={e => setForm({ ...form, codigo: e.target.value })} placeholder="F-001" maxLength={20} /></label>
        <label>Fecha *<input type="date" value={form.fecha} onChange={e => setForm({ ...form, fecha: e.target.value })} /></label>
        <label>Cliente *
          <select value={form.cod_cliente} onChange={e => setForm({ ...form, cod_cliente: e.target.value })}>
            <option value="">-- Selecciona --</option>
            {clientes.map(c => <option key={c.codigo} value={c.codigo}>{c.codigo} - {c.nombre}</option>)}
          </select>
        </label>
      </div>

      <div className="fila agregar">
        <label>Producto
          <select value={linea.cod_producto} onChange={e => setLinea({ ...linea, cod_producto: e.target.value })}>
            <option value="">-- Selecciona --</option>
            {productos.map(p => <option key={p.codigo} value={p.codigo}>{p.nombre} ({dinero(p.precio)})</option>)}
          </select>
        </label>
        <label>Cantidad<input type="number" min="1" step="1" value={linea.cantidad} onChange={e => setLinea({ ...linea, cantidad: e.target.value })} /></label>
        <button type="button" className="btn-secundario" onClick={agregarLinea}>Agregar producto</button>
      </div>

      <table>
        <thead><tr><th>#</th><th>Producto</th><th>Precio</th><th>Cantidad</th><th>Subtotal</th><th></th></tr></thead>
        <tbody>
          {lineas.map(l => (
            <tr key={l.codigo}>
              <td>{l.codigo}</td><td>{nombreDe(l.cod_producto)}</td><td>{dinero(precioDe(l.cod_producto))}</td>
              <td>{l.cantidad}</td><td>{dinero(precioDe(l.cod_producto) * l.cantidad)}</td>
              <td><button type="button" className="btn-peligro" onClick={() => setLineas(lineas.filter(x => x !== l))}>Quitar</button></td>
            </tr>
          ))}
          {lineas.length === 0 && <tr><td colSpan={6} className="vacio">Agrega productos a la factura</td></tr>}
        </tbody>
      </table>

      <div className="totales">
        <span>Total: <b>{dinero(total)}</b></span>
        <span>IVA (15%): <b>{dinero(iva)}</b></span>
        <label>Descuento<input type="number" min="0" step="0.01" value={form.descuento} onChange={e => setForm({ ...form, descuento: e.target.value })} /></label>
        <span className="pagar">Total a pagar: <b>{dinero(totalPagar)}</b></span>
      </div>

      <div className="acciones"><button className="btn-primario">Registrar factura</button></div>
    </form>
  )
}
