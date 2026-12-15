import { solicitarApi } from '../../compartido/api'
import type { DatosTecnico, EspecialidadTecnica, Tecnico } from './modelo'

type TecnicoApi = {
  codigo: string
  usuarioId: string | null
  nombre: string
  cargo: string
  especialidad: EspecialidadTecnica
  activo: boolean
  fechaRegistro: string
}

function adaptarTecnico(tecnico: TecnicoApi): Tecnico {
  return {
    codigo: tecnico.codigo,
    usuarioId: tecnico.usuarioId,
    nombre: tecnico.nombre,
    cargo: tecnico.cargo,
    especialidad: tecnico.especialidad,
    activo: tecnico.activo,
    fechaRegistro: new Intl.DateTimeFormat('es-BO', {
      day: '2-digit', month: 'short', year: 'numeric',
    }).format(new Date(tecnico.fechaRegistro)).replace('.', ''),
  }
}

export async function listarTecnicos() {
  const tecnicos = await solicitarApi<TecnicoApi[]>('/tecnicos?incluirInactivos=true')
  return tecnicos.map(adaptarTecnico)
}

export async function registrarTecnico(datos: DatosTecnico) {
  return adaptarTecnico(await solicitarApi<TecnicoApi>('/tecnicos', {
    method: 'POST', body: JSON.stringify(datos),
  }))
}

export async function actualizarTecnico(codigo: string, datos: DatosTecnico) {
  return adaptarTecnico(await solicitarApi<TecnicoApi>(`/tecnicos/${codigo}`, {
    method: 'PATCH', body: JSON.stringify(datos),
  }))
}

export async function cambiarEstadoTecnico(tecnico: Tecnico) {
  const ruta = tecnico.activo ? `/tecnicos/${tecnico.codigo}` : `/tecnicos/${tecnico.codigo}/reactivar`
  const method = tecnico.activo ? 'DELETE' : 'POST'
  return adaptarTecnico(await solicitarApi<TecnicoApi>(ruta, { method }))
}
