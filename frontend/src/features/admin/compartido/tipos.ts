export type CampoFormulario = {
  nombre: string
  etiqueta: string
  tipo?: string
  obligatorio?: boolean
  minimo?: number
  maximo?: number
  opciones?: string[]
  valor?: string | number
  multiple?: boolean
  accept?: string
  grupo?: string
}

export type ModuloAdmin = 'celulares' | 'pantallas' | 'clientes' | 'ordenes' | 'mis-trabajos' | 'tecnicos' | 'ganancias' | 'reportes' | 'usuarios' | 'bitacora'
