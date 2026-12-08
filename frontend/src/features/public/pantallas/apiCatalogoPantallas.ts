import { resolverUrlApi, solicitarApi } from '../../admin/compartido/api'

export type TecnologiaPantallaPublica = 'LCD' | 'Incell' | 'AMOLED'
export type PantallaPublica = {
  codigo: string
  marca: string
  modelo: string
  tecnologia: TecnologiaPantallaPublica
  tieneMarco: boolean
  panelOriginal: boolean
  calidad: string
  stock: number
  precio: number
  compatibilidades: Array<{ marca: string; modelo: string; codigoModelo: string | null }>
  fotos: Array<{ url: string; posicion: number }>
}

export async function listarPantallasPublicas() {
  const pantallas = await solicitarApi<PantallaPublica[]>('/catalogo-publico/pantallas')
  return pantallas.map((pantalla) => ({
    ...pantalla,
    fotos: pantalla.fotos.map((foto) => ({ ...foto, url: resolverUrlApi(foto.url) })),
  }))
}

export function estadoPantalla(stock: number) {
  if (stock === 0) return 'Agotada'
  if (stock <= 2) return `Últimas ${stock}`
  return 'Disponible'
}
