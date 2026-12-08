export type TrabajoDiario = {
  id: string
  ordenCodigo: string
  fecha: string
  tecnicoCodigo: string
  tecnicoNombre: string
  clienteId: string
  clienteNombre: string
  modelo: string
  trabajo: string
  cobrado: number
  capital: number
  ganancia: number
  comisionTecnico: number
}

export type DatosTrabajo = {
  fecha: string
  tecnicoCodigo: string
  clienteCodigo: string
  trabajo: string
  cobrado: number
  capital: number
}
