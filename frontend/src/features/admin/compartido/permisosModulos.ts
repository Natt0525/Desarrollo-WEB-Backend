import { obtenerUsuarioSesion } from './api'
import type { ModuloAdmin } from './tipos'

export const modulosAdmin: Array<{ id: ModuloAdmin; icono: string; texto: string; permiso: string }> = [
  { id: 'celulares', icono: '▣', texto: 'Celulares', permiso: 'inventario.gestionar' },
  { id: 'pantallas', icono: '▤', texto: 'Pantallas', permiso: 'inventario.gestionar' },
  { id: 'clientes', icono: '◎', texto: 'Clientes', permiso: 'clientes.gestionar' },
  { id: 'tecnicos', icono: '◇', texto: 'Técnicos', permiso: 'administracion.gestionar' },
  { id: 'ganancias', icono: '↗', texto: 'Ganancias', permiso: 'reportes.ver' },
  { id: 'reportes', icono: '▥', texto: 'Reportes', permiso: 'reportes.ver' },
  { id: 'usuarios', icono: 'U', texto: 'Usuarios', permiso: 'administracion.gestionar' },
]

modulosAdmin.splice(3, 0, { id: 'ordenes', icono: 'OT', texto: 'Órdenes', permiso: 'ordenes.gestionar' })

export function obtenerModulosPermitidos() {
  const permisos = obtenerUsuarioSesion()?.permisos ?? []
  return modulosAdmin.filter((modulo) => permisos.includes(modulo.permiso)).map((modulo) => modulo.id)
}
