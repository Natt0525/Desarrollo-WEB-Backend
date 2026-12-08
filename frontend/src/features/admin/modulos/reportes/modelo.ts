export type PuntoReporte = {
  fecha: string
  ingresos: number
  costos: number
  comisiones: number
  resultado: number
  operaciones: number
}

export type ResumenReporte = {
  mes: string
  generadoEn: string
  totales: {
    ingresos: number
    costos: number
    comisiones: number
    gananciaBruta: number
    resultadoNeto: number
    operaciones: number
  }
  reparaciones: {
    cantidad: number
    ingresos: number
    costos: number
    comisiones: number
    resultadoNeto: number
  }
  inventario: {
    cantidad: number
    ingresos: number
    costos: number
    resultadoNeto: number
  }
  serieDiaria: PuntoReporte[]
}
