const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '')

export function resolverUrlApi(ruta: string) {
  return ruta.startsWith('http://') || ruta.startsWith('https://') ? ruta : `${API_URL}${ruta}`
}

type RespuestaError = {
  message?: string | string[]
}

export async function solicitarApi<T>(ruta: string, opciones?: RequestInit): Promise<T> {
  const respuesta = await fetch(`${API_URL}${ruta}`, {
    ...opciones,
    headers: {
      ...(opciones?.body && !(opciones.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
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
