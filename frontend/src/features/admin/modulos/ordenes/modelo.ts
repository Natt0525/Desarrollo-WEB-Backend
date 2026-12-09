export type EstadoOrden = 'recibido' | 'diagnostico' | 'esperando_aprobacion' | 'aprobado' | 'en_reparacion' | 'listo' | 'entregado' | 'devuelto_sin_reparar' | 'cancelado'
export type EstadoTrabajo = 'pendiente' | 'asignado' | 'en_progreso' | 'completado' | 'cancelado'

export type TrabajoOrden = { id: string; tecnicoCodigo: string | null; tecnicoNombre: string | null; descripcion: string; diagnostico: string | null; estado: EstadoTrabajo; precio: number | null; capital: number | null }
export type PresupuestoOrden = { id: string; version: number; montoTotal: number; notas: string | null; fecha: string; respuesta: 'pendiente' | 'aprobado' | 'rechazado' | 'cambio_solicitado'; comentarioRespuesta: string | null; items: Array<{ id: string; trabajoId: string | null; descripcion: string; cantidad: number; precioUnitario: number }> }
export type Orden = {
  codigo: string; clienteCodigo: string; clienteNombre: string; clienteTelefono: string; marca: string; modelo: string; imei: string | null
  fallaReportada: string; accesorios: string | null; verificacionPendiente: boolean; diagnostico: string | null; estado: EstadoOrden
  ubicacion: string | null; siguientePaso: string | null; fechaRecepcion: string; fechaPrometida: string | null; fechaCierre: string | null
  trabajos: TrabajoOrden[]; pagado: number; saldo?: number
  pagos?: Array<{ id: string; tipo: 'anticipo' | 'pago' | 'reembolso'; monto: number; metodo: string; referencia: string | null; fecha: string }>
  presupuestos?: PresupuestoOrden[]; fotos?: Array<{ id: string; tipo: string; nombreOriginal: string; fecha: string; url: string }>
}

export const etiquetasEstado: Record<EstadoOrden, string> = {
  recibido: 'Recibido', diagnostico: 'Diagnóstico', esperando_aprobacion: 'Esperando aprobación', aprobado: 'Aprobado',
  en_reparacion: 'En reparación', listo: 'Listo', entregado: 'Entregado', devuelto_sin_reparar: 'Devuelto sin reparar', cancelado: 'Cancelado',
}
