export const moneda = new Intl.NumberFormat('es-BO')

export function leerTexto(datos: FormData, campo: string) {
  return String(datos.get(campo) ?? '').trim()
}

export function crearCodigo(prefijo: string) {
  return `${prefijo}-${crypto.randomUUID().slice(0, 8)}`
}

export function normalizarTelefono(telefono: string) {
  return telefono.replace(/\D/g, '').replace(/^591/, '')
}

export function leerImagen(datos: FormData, imagenAlternativa: string) {
  const archivo = datos.get('imagen')

  if (!(archivo instanceof File) || !archivo.size) return imagenAlternativa

  const tiposPermitidos = ['image/jpeg', 'image/png', 'image/webp']
  const tamanoMaximo = 3 * 1024 * 1024

  if (!tiposPermitidos.includes(archivo.type) || archivo.size > tamanoMaximo) {
    throw new Error('Usa una imagen JPG, PNG o WebP de hasta 3 MB.')
  }

  return URL.createObjectURL(archivo)
}

export function leerImagenes(
  datos: FormData,
  campo = 'imagenes',
  imagenesAlternativas: string[] = [],
) {
  const archivos = leerArchivosImagen(datos, campo)

  if (archivos.length === 0) return imagenesAlternativas

  return archivos.map((archivo) => URL.createObjectURL(archivo))
}

export function leerArchivosImagen(datos: FormData, campo = 'imagenes') {
  const archivos = datos
    .getAll(campo)
    .filter((archivo): archivo is File => archivo instanceof File && archivo.size > 0)

  if (archivos.length > 5) {
    throw new Error('Puedes subir como máximo 5 fotografías por equipo.')
  }

  const tiposPermitidos = ['image/jpeg', 'image/png', 'image/webp']

  archivos.forEach((archivo) => {
    if (!tiposPermitidos.includes(archivo.type)) {
      throw new Error('Las fotografías deben estar en formato JPG, PNG o WebP.')
    }

    if (archivo.size > 3 * 1024 * 1024) {
      throw new Error('Cada fotografía debe pesar 3 MB o menos.')
    }
  })

  return archivos
}
