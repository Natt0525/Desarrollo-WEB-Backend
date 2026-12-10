import { cerrarSesionLocal, guardarSesion, solicitarApi, type UsuarioSesion } from '../compartido/api'

export type Captcha = { id: string; pregunta: string; expiraEnSegundos: number }

export const consultarEstado = () => solicitarApi<{ requiereConfiguracion: boolean }>('/autenticacion/estado')
export const solicitarCaptcha = () => solicitarApi<Captcha>('/autenticacion/captcha')

export async function ingresar(datos: { usuario: string; contrasena: string; captchaId: string; captchaRespuesta: string; recordar: boolean }) {
  const respuesta = await solicitarApi<{ token: string; usuario: UsuarioSesion }>('/autenticacion/login', { method: 'POST', body: JSON.stringify(datos) })
  guardarSesion(respuesta.token, respuesta.usuario, datos.recordar)
  return respuesta.usuario
}

export const configurarPropietario = (datos: { nombreUsuario: string; correo: string | null; contrasena: string; tokenConfiguracion: string }) =>
  solicitarApi<UsuarioSesion>('/autenticacion/configurar-propietario', { method: 'POST', body: JSON.stringify(datos) })

export const verificarSesion = () => solicitarApi<{ usuario: UsuarioSesion }>('/autenticacion/sesion')

export async function salir() {
  try { await solicitarApi('/autenticacion/logout', { method: 'POST' }) } finally { cerrarSesionLocal() }
}

export const solicitarRecuperacion = (usuario: string) => solicitarApi<{ mensaje: string; codigoRecuperacion?: string }>('/autenticacion/recuperacion', { method: 'POST', body: JSON.stringify({ usuario }) })
export const restablecer = (token: string, contrasena: string) => solicitarApi<{ mensaje: string }>('/autenticacion/restablecer', { method: 'POST', body: JSON.stringify({ token, contrasena }) })
