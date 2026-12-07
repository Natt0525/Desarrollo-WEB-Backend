import sinFoto from '../../../../assets/no-photo.svg'
import { resolverUrlApi, solicitarApi } from '../../compartido/api'
import type { Pantalla, TecnologiaPantalla } from './modelo'

export type CompatibilidadPantallaApi = {
  marca: string
  modelo: string
  codigoModelo?: string
}

export type DatosPantallaApi = {
  marca: string
  modelo: string
  tecnologia: TecnologiaPantalla
  tieneMarco: boolean
  panelOriginal: boolean
  calidad: string
  stock: number
  precio: number
  costo: number
  proveedor: string
  garantia?: string
  ubicacion?: string
  notas?: string
  compatibilidades: CompatibilidadPantallaApi[]
}

type PantallaApi = Omit<DatosPantallaApi, 'proveedor'> & {
  codigo: string
  proveedor: string | null
  activo: boolean
  fotos: Array<{ id: string; url: string; posicion: number; nombreOriginal: string }>
}

function adaptarPantalla(pantalla: PantallaApi): Pantalla {
  const compatibilidad = pantalla.compatibilidades
    .map(({ marca, modelo, codigoModelo }) => codigoModelo || `${marca} ${modelo}`)
    .join(' / ')
  const imagenes = pantalla.fotos.map(({ url }) => resolverUrlApi(url))
  return {
    id: pantalla.codigo,
    marca: pantalla.marca,
    modelo: pantalla.modelo,
    compatibilidad,
    tecnologia: pantalla.tecnologia,
    tieneMarco: pantalla.tieneMarco,
    panelOriginal: pantalla.panelOriginal,
    calidad: pantalla.calidad,
    stock: pantalla.stock,
    precio: pantalla.precio,
    imagen: imagenes[0] ?? sinFoto,
    imagenes: imagenes.length ? imagenes : [sinFoto],
    costo: pantalla.costo,
    proveedor: pantalla.proveedor || 'Sin proveedor',
    garantia: pantalla.garantia || 'Sin cobertura registrada',
    ubicacion: pantalla.ubicacion || 'Sin ubicación',
    notas: pantalla.notas || '',
  }
}

export async function listarPantallas() {
  return (await solicitarApi<PantallaApi[]>('/pantallas')).map(adaptarPantalla)
}

export async function registrarPantalla(datos: DatosPantallaApi) {
  return adaptarPantalla(await solicitarApi<PantallaApi>('/pantallas', {
    method: 'POST',
    body: JSON.stringify(datos),
  }))
}

export async function actualizarPantalla(codigo: string, datos: Partial<Omit<DatosPantallaApi, 'stock'>>) {
  return adaptarPantalla(await solicitarApi<PantallaApi>(`/pantallas/${codigo}`, {
    method: 'PATCH',
    body: JSON.stringify(datos),
  }))
}

export async function ajustarStockPantalla(codigo: string, stock: number) {
  return adaptarPantalla(await solicitarApi<PantallaApi>(`/pantallas/${codigo}/stock`, {
    method: 'PATCH',
    body: JSON.stringify({ stock }),
  }))
}

export async function subirFotosPantalla(codigo: string, archivos: File[]) {
  const cuerpo = new FormData()
  archivos.forEach((archivo) => cuerpo.append('fotos', archivo))
  return adaptarPantalla(await solicitarApi<PantallaApi>(`/pantallas/${codigo}/fotos`, {
    method: 'POST',
    body: cuerpo,
  }))
}
