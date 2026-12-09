import { obtenerSesion, cerrarSesion } from './auth.js'

// Todas las peticiones van al API Gateway (misma URL del frontend, ruta /api)
const BASE = import.meta.env.VITE_API_URL ?? ''

// Une los distintos formatos de error de los microservicios en un solo mensaje
function leerError(datos, estado) {
  if (!datos) return `Error ${estado}`
  const texto = datos.mensaje ?? datos.message ?? datos.detail ?? datos.error
  if (Array.isArray(texto)) {
    return texto.map(t => (typeof t === 'string' ? t : `${t.loc?.at(-1) ?? ''}: ${t.msg}`)).join(' · ')
  }
  return texto ?? `Error ${estado}`
}

export async function api(ruta, { method = 'GET', body } = {}) {
  const sesion = obtenerSesion()
  const respuesta = await fetch(`${BASE}${ruta}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(sesion ? { Authorization: `Bearer ${sesion.token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  })

  const datos = await respuesta.json().catch(() => null)

  // Token vencido o no enviado: se vuelve al login (excepto en el propio login)
  if (respuesta.status === 401 && ruta !== '/api/auth/login') {
    cerrarSesion()
    window.location.href = '/login'
  }
  if (!respuesta.ok) {
    throw new Error(leerError(datos, respuesta.status))
  }
  return datos
}

export const dinero = (valor) =>
  Number(valor ?? 0).toLocaleString('es-EC', { style: 'currency', currency: 'USD' })
