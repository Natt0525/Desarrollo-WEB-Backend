import sinFoto from '../../../../assets/no-photo.svg'
import { resolverUrlApi, solicitarApi } from '../../compartido/api'
import type { Celular, EstadoCelular } from './modelo'

export type ResultadoRevision = 'Original' | 'Cambiado' | 'Reparado' | 'Pendiente de verificar'
export type RevisionCelularApi = {
  componente: 'Glass' | 'Pantalla' | 'Batería'
  resultado: ResultadoRevision
  notas?: string
}

export type DatosCelularApi = {
  marca: string
  modelo: string
  imei: string
  ram: string
  almacenamiento: string
  color: string
  estadoEstetico: string
  bateria?: number | null
  red?: string
  accesorios?: string
  garantia?: string
  costo: number
  precio: number
  estado?: EstadoCelular
  notas?: string
  revisiones: RevisionCelularApi[]
}

type CelularApi = Omit<DatosCelularApi, 'revisiones'> & {
  codigo: string
  activo: boolean
  revisiones: Array<RevisionCelularApi & { id: string }>
  fotos: Array<{ id: string; url: string; posicion: number; nombreOriginal: string }>
}

function adaptarCelular(celular: CelularApi): Celular {
  const imagenes = celular.fotos.map(({ url }) => resolverUrlApi(url))
  return {
    id: celular.codigo,
    marca: celular.marca,
    modelo: celular.modelo,
    almacenamiento: celular.almacenamiento,
    ram: celular.ram,
    color: celular.color,
    estadoEstetico: celular.estadoEstetico,
    bateria: celular.bateria ?? 0,
    precio: celular.precio,
    costo: celular.costo,
    estado: celular.estado ?? 'Disponible',
    imagen: imagenes[0] ?? sinFoto,
    imagenes: imagenes.length ? imagenes : [sinFoto],
    componentes: celular.revisiones.map(({ componente, resultado }) => `${componente}: ${resultado}`),
    red: celular.red || 'Pendiente de verificar',
    garantia: celular.garantia || 'Sin garantía registrada',
    accesorios: celular.accesorios || 'Sin accesorios',
    imei: celular.imei,
    notas: celular.notas || '',
    especificaciones: [
      { etiqueta: 'Memoria', valor: `${celular.ram} RAM · ${celular.almacenamiento}` },
      { etiqueta: 'Red', valor: celular.red || 'Pendiente de verificar' },
      { etiqueta: 'Características adicionales', valor: celular.notas || 'Sin observaciones' },
    ],
  }
}

export async function listarCelulares() {
  return (await solicitarApi<CelularApi[]>('/celulares')).map(adaptarCelular)
}

export async function registrarCelular(datos: DatosCelularApi) {
  return adaptarCelular(await solicitarApi<CelularApi>('/celulares', {
    method: 'POST',
    body: JSON.stringify(datos),
  }))
}

export async function actualizarCelular(codigo: string, datos: Partial<DatosCelularApi>) {
  return adaptarCelular(await solicitarApi<CelularApi>(`/celulares/${codigo}`, {
    method: 'PATCH',
    body: JSON.stringify(datos),
  }))
}

export async function subirFotosCelular(codigo: string, archivos: File[]) {
  const cuerpo = new FormData()
  archivos.forEach((archivo) => cuerpo.append('fotos', archivo))
  return adaptarCelular(await solicitarApi<CelularApi>(`/celulares/${codigo}/fotos`, {
    method: 'POST',
    body: cuerpo,
  }))
}
