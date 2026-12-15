export type RolUsuario = 'propietario' | 'editor' | 'redactor' | 'tecnico'

export type UsuarioAdmin = {
  id: string
  nombreUsuario: string
  correo: string | null
  fortalezaContrasena: 'debil' | 'intermedia' | 'fuerte'
  activo: boolean
  roles: RolUsuario[]
  permisos: string[]
}

export type DatosUsuario = {
  nombreUsuario: string
  correo: string | null
  contrasena: string
  rol: RolUsuario
  tecnicoCodigo?: string
}

export const rolesUsuario: Array<{ id: RolUsuario; nombre: string; descripcion: string }> = [
  { id: 'editor', nombre: 'Editor', descripcion: 'Clientes, inventario, ventas y reportes.' },
  { id: 'redactor', nombre: 'Redactor', descripcion: 'Clientes y consulta de reportes.' },
  { id: 'tecnico', nombre: 'Técnico', descripcion: 'Solo sus trabajos asignados.' },
  { id: 'propietario', nombre: 'Propietario', descripcion: 'Control total, incluidos usuarios y personal.' },
]
