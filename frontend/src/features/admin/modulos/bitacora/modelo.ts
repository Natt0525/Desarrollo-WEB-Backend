export type EventoAcceso =
  | 'inicio_exitoso'
  | 'inicio_fallido'
  | 'cierre_sesion'
  | 'bloqueo'
  | 'recuperacion_solicitada'
  | 'recuperacion_completada'

export type RegistroAcceso = {
  id: string
  usuario: { id: string; nombreUsuario: string } | null
  usuarioIntentado: string | null
  evento: EventoAcceso
  direccionIp: string
  navegador: string | null
  fechaEvento: string
}

export type ConsultaBitacora = {
  pagina: number
  limite: number
  buscar: string
  evento: EventoAcceso | ''
  desde: string
  hasta: string
}

export type RespuestaBitacora = {
  registros: RegistroAcceso[]
  paginacion: { pagina: number; limite: number; total: number; totalPaginas: number }
}
