import { solicitarApi } from '../../compartido/api'
import type { ConsultaBitacora, RespuestaBitacora } from './modelo'

export function listarBitacora(consulta: ConsultaBitacora, signal?: AbortSignal) {
  const parametros = new URLSearchParams({
    pagina: String(consulta.pagina),
    limite: String(consulta.limite),
  })
  if (consulta.buscar) parametros.set('buscar', consulta.buscar)
  if (consulta.evento) parametros.set('evento', consulta.evento)
  if (consulta.desde) parametros.set('desde', consulta.desde)
  if (consulta.hasta) parametros.set('hasta', consulta.hasta)
  return solicitarApi<RespuestaBitacora>(`/bitacora-accesos?${parametros}`, { signal })
}
