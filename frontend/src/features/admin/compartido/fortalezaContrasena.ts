export type FortalezaContrasena = 'debil' | 'intermedia' | 'fuerte'

// Mantener estos criterios alineados con backend/src/autenticacion/seguridad.ts.
export function clasificarContrasena(valor: string): FortalezaContrasena {
  let puntos = valor.length >= 12 ? 2 : 1
  puntos += /[a-z]/.test(valor) && /[A-Z]/.test(valor) ? 1 : 0
  puntos += /\d/.test(valor) ? 1 : 0
  puntos += /[^a-zA-Z0-9]/.test(valor) ? 1 : 0
  return puntos >= 5 ? 'fuerte' : puntos >= 3 ? 'intermedia' : 'debil'
}

export function validarContrasena(valor: string): string | undefined {
  if (valor.length < 10) return 'Usa al menos 10 caracteres.'
  if (valor.length > 128) return 'Usa como máximo 128 caracteres.'
  if (clasificarContrasena(valor) === 'debil') {
    return 'Mejora la contraseña combinando mayúsculas, minúsculas, números o símbolos.'
  }
}
