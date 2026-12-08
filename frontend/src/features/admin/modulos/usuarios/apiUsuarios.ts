import { solicitarApi } from '../../compartido/api'
import type { DatosUsuario, UsuarioAdmin } from './modelo'

export function listarUsuarios() {
  return solicitarApi<UsuarioAdmin[]>('/usuarios')
}

export function registrarUsuario(datos: DatosUsuario) {
  return solicitarApi<UsuarioAdmin>('/usuarios', { method: 'POST', body: JSON.stringify(datos) })
}

export function cambiarEstadoUsuario(usuario: UsuarioAdmin) {
  return solicitarApi<UsuarioAdmin>(`/usuarios/${usuario.id}/estado`, {
    method: 'PATCH', body: JSON.stringify({ activo: !usuario.activo }),
  })
}
