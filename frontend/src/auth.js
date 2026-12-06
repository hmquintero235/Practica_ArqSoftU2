// Guarda la sesión en sessionStorage: se borra al cerrar la pestaña
const CLAVE = 'sesion'

export function obtenerSesion() {
  try {
    const sesion = JSON.parse(sessionStorage.getItem(CLAVE))
    if (!sesion?.token) return null

    // Si el token ya expiró, se cierra la sesión
    const payload = JSON.parse(atob(sesion.token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    if (payload.exp * 1000 < Date.now()) {
      cerrarSesion()
      return null
    }
    return sesion
  } catch {
    return null
  }
}

export function guardarSesion(sesion) {
  sessionStorage.setItem(CLAVE, JSON.stringify(sesion))
}

export function cerrarSesion() {
  sessionStorage.removeItem(CLAVE)
}

export const esAdmin = (sesion) => sesion?.rol === 'ADMINISTRADOR'
