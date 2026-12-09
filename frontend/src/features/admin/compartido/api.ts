const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '')
const CLAVE_TOKEN = 'zion_token'
const CLAVE_USUARIO = 'zion_usuario'

export type UsuarioSesion = { id: string; nombreUsuario: string; correo: string | null; roles: string[]; permisos: string[] }

export function obtenerTokenSesion() {
  return sessionStorage.getItem(CLAVE_TOKEN) || localStorage.getItem(CLAVE_TOKEN)
}

export function guardarSesion(token: string, usuario: UsuarioSesion, recordar: boolean) {
  cerrarSesionLocal()
  const almacenamiento = recordar ? localStorage : sessionStorage
  almacenamiento.setItem(CLAVE_TOKEN, token)
  almacenamiento.setItem(CLAVE_USUARIO, JSON.stringify(usuario))
}

export function obtenerUsuarioSesion(): UsuarioSesion | null {
  const valor = sessionStorage.getItem(CLAVE_USUARIO) || localStorage.getItem(CLAVE_USUARIO)
  if (!valor) return null
  try { return JSON.parse(valor) as UsuarioSesion } catch { return null }
}

export function tienePermisoSesion(permiso: string) {
  return obtenerUsuarioSesion()?.permisos.includes(permiso) ?? false
}

export function cerrarSesionLocal() {
  for (const almacenamiento of [sessionStorage, localStorage]) {
    almacenamiento.removeItem(CLAVE_TOKEN)
    almacenamiento.removeItem(CLAVE_USUARIO)
  }
}

export function resolverUrlApi(ruta: string) {
  return ruta.startsWith('http://') || ruta.startsWith('https://') ? ruta : `${API_URL}${ruta}`
}

type RespuestaError = {
  message?: string | string[]
}

export async function solicitarApi<T>(ruta: string, opciones?: RequestInit): Promise<T> {
  const token = obtenerTokenSesion()
  const respuesta = await fetch(`${API_URL}${ruta}`, {
    ...opciones,
    headers: {
      ...(opciones?.body && !(opciones.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opciones?.headers,
    },
  })

  if (!respuesta.ok) {
    let detalle: RespuestaError = {}
    try {
      detalle = await respuesta.json() as RespuestaError
    } catch {
      // La respuesta puede no contener JSON cuando el servidor no está disponible.
    }
    const mensaje = Array.isArray(detalle.message) ? detalle.message.join(' ') : detalle.message
    throw new Error(mensaje || `La API respondió con el estado ${respuesta.status}.`)
  }

  return respuesta.json() as Promise<T>
}

export async function descargarArchivoApi(ruta: string) {
  const token = obtenerTokenSesion()
  const respuesta = await fetch(`${API_URL}${ruta}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!respuesta.ok) {
    let detalle: RespuestaError = {}
    try { detalle = await respuesta.json() as RespuestaError } catch { /* Puede ser una respuesta sin JSON. */ }
    const mensaje = Array.isArray(detalle.message) ? detalle.message.join(' ') : detalle.message
    throw new Error(mensaje || `La API respondió con el estado ${respuesta.status}.`)
  }
  return respuesta.blob()
}
