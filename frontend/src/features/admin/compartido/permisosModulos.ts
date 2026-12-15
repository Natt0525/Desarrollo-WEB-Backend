import { obtenerUsuarioSesion } from './api'
import type { ModuloAdmin } from './tipos'

export const modulosAdmin: Array<{ id: ModuloAdmin; icono: string; texto: string; permiso: string }> = [
  { id: 'celulares', icono: 'C', texto: 'Celulares', permiso: 'inventario.gestionar' },
  { id: 'pantallas', icono: 'P', texto: 'Pantallas', permiso: 'inventario.gestionar' },
  { id: 'clientes', icono: 'CL', texto: 'Clientes', permiso: 'clientes.gestionar' },
  { id: 'mis-trabajos', icono: 'MT', texto: 'Mis trabajos', permiso: 'trabajos_asignados.ver' },
  { id: 'tecnicos', icono: 'T', texto: 'Técnicos', permiso: 'administracion.gestionar' },
  { id: 'ganancias', icono: 'G', texto: 'Ganancias', permiso: 'reportes.ver' },
  { id: 'reportes', icono: 'R', texto: 'Reportes', permiso: 'reportes.ver' },
  { id: 'usuarios', icono: 'U', texto: 'Usuarios', permiso: 'administracion.gestionar' },
  { id: 'bitacora', icono: 'B', texto: 'Bitácora', permiso: 'administracion.gestionar' },
]

export function obtenerModulosPermitidos() {
  const permisos = obtenerUsuarioSesion()?.permisos ?? []
  return modulosAdmin.filter((modulo) => permisos.includes(modulo.permiso)).map((modulo) => modulo.id)
}
