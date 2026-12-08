import { solicitarApi } from '../../compartido/api'
import type { DatosTrabajo, TrabajoDiario } from './modelo'

type TrabajoApi = Omit<TrabajoDiario, 'clienteId'> & { clienteCodigo: string }

function adaptarTrabajo(trabajo: TrabajoApi): TrabajoDiario {
  return { ...trabajo, clienteId: trabajo.clienteCodigo }
}

export async function listarGanancias() {
  return (await solicitarApi<TrabajoApi[]>('/ganancias')).map(adaptarTrabajo)
}

export async function registrarGanancia(datos: DatosTrabajo) {
  return adaptarTrabajo(await solicitarApi<TrabajoApi>('/ganancias', {
    method: 'POST',
    body: JSON.stringify({
      fecha: datos.fecha,
      tecnicoCodigo: datos.tecnicoCodigo,
      clienteCodigo: datos.clienteCodigo,
      trabajo: datos.trabajo,
      cobrado: datos.cobrado,
      capital: datos.capital,
    }),
  }))
}

export async function actualizarCapitalGanancia(id: string, capital: number) {
  return adaptarTrabajo(await solicitarApi<TrabajoApi>(`/ganancias/${id}/capital`, {
    method: 'PATCH', body: JSON.stringify({ capital }),
  }))
}
