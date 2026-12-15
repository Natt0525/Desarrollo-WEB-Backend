export const especialidadesTecnicas = ['Microsoldadura', 'Hardware', 'Software'] as const

export type EspecialidadTecnica = (typeof especialidadesTecnicas)[number]

export type Tecnico = {
  codigo: string
  usuarioId: string | null
  nombre: string
  cargo: string
  especialidad: EspecialidadTecnica
  activo: boolean
  fechaRegistro: string
}

export type DatosTecnico = Pick<Tecnico, 'nombre' | 'cargo' | 'especialidad'>
