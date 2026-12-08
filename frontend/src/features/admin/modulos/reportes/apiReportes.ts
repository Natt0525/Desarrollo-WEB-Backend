import { descargarArchivoApi, solicitarApi } from '../../compartido/api'
import type { ResumenReporte } from './modelo'

export function cargarReporteMensual(mes: string) {
  return solicitarApi<ResumenReporte>(`/reportes/mensual?mes=${encodeURIComponent(mes)}`)
}

export function descargarReporteMensual(mes: string) {
  return descargarArchivoApi(`/reportes/mensual.pdf?mes=${encodeURIComponent(mes)}`)
}
