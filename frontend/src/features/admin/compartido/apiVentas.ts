import { solicitarApi } from './api'

export type MetodoPagoVenta = 'efectivo' | 'qr' | 'transferencia' | 'tarjeta' | 'otro'
export type PagoVenta = { metodo: MetodoPagoVenta; monto: number; referencia?: string }

export type ComprobanteVenta = {
  codigo: string
  estado: 'completada' | 'cancelada' | 'reembolsada'
  fechaVenta: string
  cliente: { codigo: string; nombre: string; telefono: string } | null
  vendedor: string
  subtotal: number
  descuento: number
  total: number
  notas: string | null
  items: Array<{
    tipoItem: 'celular_usado' | 'pantalla'
    productoCodigo: string
    descripcion: string
    cantidad: number
    precioUnitario: number
    totalLinea: number
  }>
  pagos: Array<{ metodo: MetodoPagoVenta; monto: number; referencia: string | null }>
  inventario: {
    tipoItem: 'celular_usado' | 'pantalla'
    productoCodigo: string
    estado?: 'Disponible' | 'Reservado' | 'Vendido'
    stock?: number
  } | null
}

export type DatosVenta = {
  tipoItem: 'celular_usado' | 'pantalla'
  productoCodigo: string
  cantidad: number
  precioUnitario: number
  cliente: { nombre: string; telefono: string }
  pagos: PagoVenta[]
  notas?: string
}

export function registrarVenta(datos: DatosVenta) {
  return solicitarApi<ComprobanteVenta>('/ventas', {
    method: 'POST',
    body: JSON.stringify(datos),
  })
}

export const etiquetasMetodoPago: Record<MetodoPagoVenta, string> = {
  efectivo: 'Efectivo',
  qr: 'QR',
  transferencia: 'Transferencia',
  tarjeta: 'Tarjeta',
  otro: 'Otro',
}

const metodos = new Set<MetodoPagoVenta>(['efectivo', 'qr', 'transferencia', 'tarjeta', 'otro'])

function metodoValido(valor: FormDataEntryValue | null): MetodoPagoVenta | null {
  return typeof valor === 'string' && metodos.has(valor as MetodoPagoVenta)
    ? valor as MetodoPagoVenta
    : null
}

export function leerPagosVenta(datos: FormData, total: number): { pagos: PagoVenta[]; error?: string } {
  const modalidad = datos.get('modalidadPago')
  if (modalidad !== 'mixto') {
    const metodo = metodoValido(datos.get('metodoPago'))
    if (!metodo) return { pagos: [], error: 'Selecciona un método de pago válido.' }
    const referencia = String(datos.get('referenciaPago') ?? '').trim()
    return { pagos: [{ metodo, monto: total, ...(referencia ? { referencia } : {}) }] }
  }

  const primerMetodo = metodoValido(datos.get('primerMetodoPago'))
  const segundoMetodo = metodoValido(datos.get('segundoMetodoPago'))
  const primerMonto = Number(datos.get('primerMontoPago'))
  const segundoMonto = Number(datos.get('segundoMontoPago'))
  if (!primerMetodo || !segundoMetodo) return { pagos: [], error: 'Selecciona los dos métodos del pago mixto.' }
  if (primerMetodo === segundoMetodo) return { pagos: [], error: 'Los métodos del pago mixto deben ser diferentes.' }
  if (!Number.isFinite(primerMonto) || primerMonto <= 0 || !Number.isFinite(segundoMonto) || segundoMonto <= 0) {
    return { pagos: [], error: 'Ingresa dos montos mayores a cero.' }
  }
  if (Math.abs((primerMonto + segundoMonto) - total) >= 0.01) {
    return { pagos: [], error: `Los dos pagos deben sumar Bs ${total.toFixed(2)}.` }
  }
  const primeraReferencia = String(datos.get('primeraReferenciaPago') ?? '').trim()
  const segundaReferencia = String(datos.get('segundaReferenciaPago') ?? '').trim()
  return {
    pagos: [
      { metodo: primerMetodo, monto: primerMonto, ...(primeraReferencia ? { referencia: primeraReferencia } : {}) },
      { metodo: segundoMetodo, monto: segundoMonto, ...(segundaReferencia ? { referencia: segundaReferencia } : {}) },
    ],
  }
}
