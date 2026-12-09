import { solicitarApi } from '../../compartido/api'
import type { EstadoOrden, EstadoTrabajo, Orden } from './modelo'

export const listarOrdenes = () => solicitarApi<Orden[]>('/ordenes')
export const obtenerOrden = (codigo: string) => solicitarApi<Orden>(`/ordenes/${codigo}`)
export const crearOrden = (datos: object) => solicitarApi<Orden>('/ordenes', { method: 'POST', body: JSON.stringify(datos) })
export const actualizarOrden = (codigo: string, datos: { diagnostico?: string; estado?: EstadoOrden; ubicacion?: string; siguientePaso?: string; fechaPrometida?: string }) => solicitarApi<Orden>(`/ordenes/${codigo}`, { method: 'PATCH', body: JSON.stringify(datos) })
export const crearTrabajo = (codigo: string, datos: object) => solicitarApi<Orden>(`/ordenes/${codigo}/trabajos`, { method: 'POST', body: JSON.stringify(datos) })
export const actualizarTrabajo = (codigo: string, id: string, datos: { estado: EstadoTrabajo; capital?: number | null }) => solicitarApi<Orden>(`/ordenes/${codigo}/trabajos/${id}`, { method: 'PATCH', body: JSON.stringify(datos) })
export const crearPresupuesto = (codigo: string, datos: object) => solicitarApi<Orden>(`/ordenes/${codigo}/presupuestos`, { method: 'POST', body: JSON.stringify(datos) })
export const responderPresupuesto = (codigo: string, id: string, datos: object) => solicitarApi<Orden>(`/ordenes/${codigo}/presupuestos/${id}/respuesta`, { method: 'POST', body: JSON.stringify(datos) })
export const registrarPago = (codigo: string, datos: object) => solicitarApi<Orden>(`/ordenes/${codigo}/pagos`, { method: 'POST', body: JSON.stringify(datos) })
export const agregarFotos = (codigo: string, tipo: string, fotos: File[]) => { const cuerpo = new FormData(); fotos.forEach((foto) => cuerpo.append('fotos', foto)); return solicitarApi<Orden>(`/ordenes/${codigo}/fotos?tipo=${tipo}`, { method: 'POST', body: cuerpo }) }
