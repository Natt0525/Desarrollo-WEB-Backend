import { solicitarApi } from '../../compartido/api'
import type { Cliente, DatosCliente } from './modelo'

type ClienteApi = {
  codigo: string
  nombre: string
  direccion: string | null
  telefono: string
  modeloCelular: string | null
  correo: string | null
  activo: boolean
  fechaRegistro: string
}

function adaptarCliente(cliente: ClienteApi): Cliente {
  return {
    id: cliente.codigo,
    nombre: cliente.nombre,
    direccion: cliente.direccion ?? '',
    telefono: cliente.telefono,
    modeloCelular: cliente.modeloCelular ?? '',
    correo: cliente.correo ?? '',
    activo: cliente.activo,
    fechaRegistro: new Intl.DateTimeFormat('es-BO', {
      day: '2-digit', month: 'short', year: 'numeric',
    }).format(new Date(cliente.fechaRegistro)).replace('.', ''),
  }
}

export async function listarClientes() {
  const clientes = await solicitarApi<ClienteApi[]>('/clientes?incluirInactivos=true')
  return clientes.map(adaptarCliente)
}

export async function registrarCliente(datos: DatosCliente) {
  return adaptarCliente(await solicitarApi<ClienteApi>('/clientes', {
    method: 'POST', body: JSON.stringify(datos),
  }))
}

export async function actualizarCliente(codigo: string, datos: DatosCliente) {
  return adaptarCliente(await solicitarApi<ClienteApi>(`/clientes/${codigo}`, {
    method: 'PATCH', body: JSON.stringify(datos),
  }))
}

export async function cambiarEstadoCliente(cliente: Cliente) {
  const ruta = cliente.activo ? `/clientes/${cliente.id}` : `/clientes/${cliente.id}/reactivar`
  const method = cliente.activo ? 'DELETE' : 'POST'
  return adaptarCliente(await solicitarApi<ClienteApi>(ruta, { method }))
}
