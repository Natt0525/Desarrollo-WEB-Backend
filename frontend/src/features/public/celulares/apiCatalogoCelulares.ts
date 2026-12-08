import { resolverUrlApi, solicitarApi } from '../../admin/compartido/api'

export type EstadoCelularPublico = 'Disponible' | 'Reservado'
export type CelularPublico = {
  codigo: string
  marca: string
  modelo: string
  almacenamiento: string
  ram: string
  color: string
  estadoEstetico: string
  bateria: number | null
  precio: number
  estado: EstadoCelularPublico
  garantia: string | null
  accesorios: string | null
  revisiones: Array<{ componente: string; resultado: string }>
  fotos: Array<{ url: string; posicion: number }>
}

export async function listarCelularesPublicos() {
  const celulares = await solicitarApi<CelularPublico[]>('/catalogo-publico/celulares')
  return celulares.map((celular) => ({
    ...celular,
    fotos: celular.fotos.map((foto) => ({ ...foto, url: resolverUrlApi(foto.url) })),
  }))
}
