import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import type { UsuarioSesion } from '../compartido/api'
import { CampoContrasenaNueva } from '../compartido/CampoContrasenaNueva'
import { configurarPropietario, consultarEstado, ingresar, restablecer, solicitarCaptcha, solicitarRecuperacion, type Captcha } from './apiAutenticacion'

const ExploradorCelular = lazy(() => import('../../shared/phone-explorer/PhoneExplorer'))
type Propiedades = { abierto: boolean; alCerrar: () => void; alIngresar: (usuario: UsuarioSesion) => void }
type Vista = 'login' | 'configuracion' | 'recuperacion'

export default function AccesoAdmin({ abierto, alCerrar, alIngresar }: Propiedades) {
  const usuarioRef = useRef<HTMLInputElement>(null)
  const dialogoRef = useRef<HTMLDivElement>(null)
  const focoAnteriorRef = useRef<HTMLElement | null>(null)
  const [vista, setVista] = useState<Vista>('login')
  const [captcha, setCaptcha] = useState<Captcha | null>(null)
  const [verClave, setVerClave] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [procesando, setProcesando] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [recuperacionSolicitada, setRecuperacionSolicitada] = useState(false)
  const [desarmado, setDesarmado] = useState(true)
  const [mostrarModelo, setMostrarModelo] = useState(() => window.matchMedia('(min-width: 821px)').matches)

  async function renovarCaptcha() {
    try { setCaptcha(await solicitarCaptcha()) } catch { setError('No se pudo cargar el CAPTCHA. Verifica que la API esté encendida.') }
  }

  useEffect(() => {
    if (!abierto) return
    void Promise.all([consultarEstado(), solicitarCaptcha()]).then(([estado, nuevoCaptcha]) => {
      setVista(estado.requiereConfiguracion ? 'configuracion' : 'login'); setCaptcha(nuevoCaptcha)
    }).catch(() => setError('No se pudo conectar con el servicio de acceso.'))
  }, [abierto])

  useEffect(() => {
    const consulta = window.matchMedia('(min-width: 821px)')
    const actualizar = () => setMostrarModelo(consulta.matches)
    consulta.addEventListener('change', actualizar)
    return () => consulta.removeEventListener('change', actualizar)
  }, [])

  useEffect(() => {
    if (!abierto) return
    focoAnteriorRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const desbordeAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const fondo = Array.from(document.querySelectorAll<HTMLElement>('.site > :not(.admin-login)'))
    fondo.forEach((elemento) => { elemento.inert = true })
    const temporizador = window.setTimeout(() => usuarioRef.current?.focus(), 80)
    const controlarTeclado = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') alCerrar()
      if (evento.key !== 'Tab') return
      const controles = Array.from(dialogoRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])') ?? []).filter((e) => !e.hidden)
      if (!controles.length) return
      if (evento.shiftKey && document.activeElement === controles[0]) { evento.preventDefault(); controles.at(-1)?.focus() }
      else if (!evento.shiftKey && document.activeElement === controles.at(-1)) { evento.preventDefault(); controles[0].focus() }
    }
    window.addEventListener('keydown', controlarTeclado)
    return () => { window.clearTimeout(temporizador); window.removeEventListener('keydown', controlarTeclado); document.body.style.overflow = desbordeAnterior; fondo.forEach((e) => { e.inert = false }); focoAnteriorRef.current?.focus() }
  }, [abierto, alCerrar])

  if (!abierto) return null

  async function enviarLogin(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault(); setProcesando(true); setError(''); setMensaje('')
    const datos = new FormData(evento.currentTarget)
    try {
      const usuario = await ingresar({ usuario: String(datos.get('usuario')), contrasena: String(datos.get('clave')), captchaId: captcha?.id || '', captchaRespuesta: String(datos.get('captcha')), recordar: datos.get('recordar') === 'on' })
      alIngresar(usuario)
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo iniciar sesión.'); await renovarCaptcha() }
    finally { setProcesando(false) }
  }

  async function enviarConfiguracion(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault(); setProcesando(true); setError('')
    const datos = new FormData(evento.currentTarget)
    try {
      await configurarPropietario({ nombreUsuario: String(datos.get('usuario')), correo: String(datos.get('correo')) || null, contrasena: String(datos.get('clave')), tokenConfiguracion: String(datos.get('tokenConfiguracion')) })
      setVista('login'); setMensaje('Cuenta propietaria creada. Ya puedes ingresar.'); await renovarCaptcha()
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo crear la cuenta.') }
    finally { setProcesando(false) }
  }

  async function enviarRecuperacion(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault(); setProcesando(true); setError('')
    const datos = new FormData(evento.currentTarget)
    try {
      if (!recuperacionSolicitada) {
        const respuesta = await solicitarRecuperacion(String(datos.get('usuario')))
        setCodigo(respuesta.codigoRecuperacion || '')
        setRecuperacionSolicitada(true)
        setMensaje(respuesta.codigoRecuperacion ? 'Código local generado para desarrollo.' : respuesta.mensaje)
      } else {
        const respuesta = await restablecer(String(datos.get('codigo')), String(datos.get('clave')))
        setMensaje(respuesta.mensaje); setCodigo(''); setRecuperacionSolicitada(false); setVista('login'); await renovarCaptcha()
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo completar la recuperación.') }
    finally { setProcesando(false) }
  }

  const titulo = vista === 'configuracion' ? 'Crea la cuenta propietaria.' : vista === 'recuperacion' ? 'Recupera tu acceso.' : 'Ingresa al taller.'
  return <div ref={dialogoRef} className="admin-login" role="dialog" aria-modal="true" aria-labelledby="titulo-acceso">
    <button className="admin-close" type="button" onClick={alCerrar} aria-label="Cerrar acceso administrativo"><span /><span /></button>
    {mostrarModelo && <section className="admin-visual" aria-label="Panel de control del taller">
      <div className="admin-phone-scene" aria-hidden="true"><Suspense fallback={<div className="phone-model-loading">Preparando modelo 3D.</div>}><ExploradorCelular exploded={desarmado} selected={null} onSelect={() => undefined} /></Suspense></div>
      <div className="admin-visual-shade" /><div className="admin-visual-top"><span>ZION TECH</span><span><i /> SISTEMA DISPONIBLE</span></div>
      <div className="admin-phone-tools"><span>ARRASTRA PARA GIRAR</span><button type="button" aria-pressed={desarmado} onClick={() => setDesarmado((v) => !v)}>{desarmado ? 'Armar teléfono' : 'Separar piezas'}</button></div>
    </section>}
    <section className="login-panel"><div className="login-heading"><p>Administración</p><h1 id="titulo-acceso">{titulo}</h1><span>{vista === 'configuracion' ? 'Disponible únicamente mientras no exista ningún usuario.' : vista === 'recuperacion' ? 'Te enviaremos un código al correo registrado en tu cuenta.' : 'Usa la cuenta asignada por el propietario.'}</span></div>
      {vista === 'login' && <form className="login-form" onSubmit={enviarLogin}>
        <label><span>Correo o usuario</span><input ref={usuarioRef} name="usuario" type="text" autoComplete="username" required /></label>
        <label><span>Contraseña</span><div className="password-field"><input name="clave" type={verClave ? 'text' : 'password'} autoComplete="current-password" required /><button type="button" onClick={() => setVerClave((v) => !v)}>{verClave ? 'Ocultar' : 'Mostrar'}</button></div></label>
        <label><span>{captcha?.pregunta || 'Cargando CAPTCHA…'}</span><div className="captcha-field"><input name="captcha" inputMode="numeric" required disabled={!captcha} /><button type="button" onClick={() => void renovarCaptcha()}>Cambiar</button></div></label>
        <div className="login-options"><label className="remember"><input type="checkbox" name="recordar" /><span>Recordar este equipo</span></label><button type="button" className="forgot" onClick={() => { setVista('recuperacion'); setError(''); setMensaje('') }}>¿Olvidaste tu contraseña?</button></div>
        <button className="login-submit" type="submit" disabled={procesando || !captcha}><span>{procesando ? 'Verificando…' : 'Ingresar al panel'}</span><b>→</b></button>
      </form>}
      {vista === 'configuracion' && <form className="login-form" onSubmit={enviarConfiguracion}>
        <label><span>Nombre de usuario</span><input ref={usuarioRef} name="usuario" type="text" minLength={3} required /></label><label><span>Correo</span><input name="correo" type="email" autoComplete="email" required /></label>
        <label><span>Secreto de configuración inicial</span><input name="tokenConfiguracion" type="password" minLength={32} maxLength={512} autoComplete="off" required /><small className="recovery-help">Debe coincidir con BOOTSTRAP_TOKEN configurado en el backend.</small></label>
        <CampoContrasenaNueva nombre="clave" etiqueta="Contraseña intermedia o fuerte" />
        <button className="login-submit" type="submit" disabled={procesando}><span>{procesando ? 'Creando…' : 'Crear cuenta propietaria'}</span><b>→</b></button>
      </form>}
      {vista === 'recuperacion' && <form className="login-form" onSubmit={enviarRecuperacion}>
        {!recuperacionSolicitada ? <label><span>Correo o usuario</span><input ref={usuarioRef} name="usuario" type="text" autoComplete="username" required /><small className="recovery-help">La cuenta debe tener un correo registrado.</small></label> : <><label><span>Código de recuperación</span><input name="codigo" type="text" defaultValue={codigo} autoComplete="one-time-code" spellCheck={false} required /><small className="recovery-help">Revisa también la carpeta de correo no deseado. El código vence en 15 minutos.</small></label><CampoContrasenaNueva nombre="clave" etiqueta="Contraseña nueva" /></>}
        <button className="login-submit" type="submit" disabled={procesando}><span>{procesando ? 'Procesando…' : recuperacionSolicitada ? 'Guardar contraseña' : 'Enviar código al correo'}</span><b>→</b></button><button className="forgot recovery-back" type="button" onClick={() => { setVista('login'); setCodigo(''); setRecuperacionSolicitada(false); setError('') }}>Volver al ingreso</button>
      </form>}
      {(error || mensaje) && <p className={`login-message ${error ? 'is-error' : ''}`} role={error ? 'alert' : 'status'}>{error || mensaje}</p>}
      <div className="login-security"><i /><span>Acceso exclusivo para personal autorizado</span></div>
    </section>
  </div>
}
