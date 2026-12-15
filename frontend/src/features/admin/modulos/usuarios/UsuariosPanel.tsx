import { useEffect, useMemo, useRef, useState } from 'react'
import { NavegacionAdmin } from '../../compartido/NavegacionAdmin'
import { obtenerUsuarioSesion } from '../../compartido/api'
import { CampoContrasenaNueva } from '../../compartido/CampoContrasenaNueva'
import { validarContrasena } from '../../compartido/fortalezaContrasena'
import type { ModuloAdmin } from '../../compartido/tipos'
import '../../compartido/estilos/registros.css'
import './usuarios.css'
import { cambiarEstadoUsuario, listarUsuarios, registrarUsuario } from './apiUsuarios'
import { rolesUsuario, type DatosUsuario, type RolUsuario, type UsuarioAdmin } from './modelo'
import { listarTecnicos } from '../tecnicos/apiTecnicos'
import type { Tecnico } from '../tecnicos/modelo'

type Propiedades = { alCambiarModulo: (modulo: ModuloAdmin) => void; alSalir: () => void }
type Filtro = 'Activos' | 'Inactivos' | 'Todos'
type Errores = Partial<Record<'nombreUsuario' | 'correo' | 'contrasena' | 'rol' | 'tecnicoCodigo', string>>

const etiquetaRol = (rol: RolUsuario) => rolesUsuario.find((item) => item.id === rol)?.nombre ?? rol

export default function UsuariosPanel({ alCambiarModulo, alSalir }: Propiedades) {
  const [usuarios, setUsuarios] = useState<UsuarioAdmin[]>([])
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('Activos')
  const [formularioAbierto, setFormularioAbierto] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [errorOperacion, setErrorOperacion] = useState('')
  const [errores, setErrores] = useState<Errores>({})
  const [aviso, setAviso] = useState('')
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([])
  const [rolSeleccionado, setRolSeleccionado] = useState<RolUsuario>('editor')
  const primerCampoRef = useRef<HTMLInputElement>(null)
  const usuarioActual = obtenerUsuarioSesion()

  useEffect(() => {
    let vigente = true
    listarUsuarios()
      .then((registros) => { if (vigente) setUsuarios(registros) })
      .catch((motivo) => { if (vigente) setErrorCarga(motivo instanceof Error ? motivo.message : 'No se pudieron cargar los usuarios.') })
      .finally(() => { if (vigente) setCargando(false) })
    return () => { vigente = false }
  }, [])

  useEffect(() => {
    let vigente = true
    listarTecnicos().then((registros) => { if (vigente) setTecnicos(registros) }).catch(() => undefined)
    return () => { vigente = false }
  }, [])

  useEffect(() => {
    if (!formularioAbierto) return
    primerCampoRef.current?.focus()
    const cerrar = (evento: KeyboardEvent) => { if (evento.key === 'Escape') setFormularioAbierto(false) }
    window.addEventListener('keydown', cerrar)
    return () => window.removeEventListener('keydown', cerrar)
  }, [formularioAbierto])

  const filtrados = useMemo(() => {
    const termino = busqueda.trim().toLocaleLowerCase('es')
    return usuarios.filter((usuario) => {
      const coincideEstado = filtro === 'Todos' || (filtro === 'Activos' ? usuario.activo : !usuario.activo)
      const contenido = `${usuario.nombreUsuario} ${usuario.correo ?? ''} ${usuario.roles.join(' ')}`.toLocaleLowerCase('es')
      return coincideEstado && (!termino || contenido.includes(termino))
    })
  }, [busqueda, filtro, usuarios])

  function cerrarFormulario() {
    setFormularioAbierto(false)
    setErrores({})
    setErrorOperacion('')
  }

  async function guardar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const formulario = evento.currentTarget
    const datos = new FormData(formulario)
    const nombreUsuario = String(datos.get('nombreUsuario') ?? '').trim()
    const correo = String(datos.get('correo') ?? '').trim()
    const contrasena = String(datos.get('contrasena') ?? '')
    const rol = String(datos.get('rol') ?? '') as RolUsuario
    const tecnicoCodigo = String(datos.get('tecnicoCodigo') ?? '')
    const nuevosErrores: Errores = {}
    if (!/^[a-zA-Z0-9._-]{3,80}$/.test(nombreUsuario)) nuevosErrores.nombreUsuario = 'Usa de 3 a 80 letras, números, puntos, guiones o guion bajo.'
    if (correo && !/^\S+@\S+\.\S+$/.test(correo)) nuevosErrores.correo = 'Escribe un correo válido.'
    const errorContrasena = validarContrasena(contrasena)
    if (errorContrasena) nuevosErrores.contrasena = errorContrasena
    if (!rolesUsuario.some((item) => item.id === rol)) nuevosErrores.rol = 'Selecciona un rol válido.'
    if (rol === 'tecnico' && !tecnicos.some((tecnico) => tecnico.codigo === tecnicoCodigo && tecnico.activo && !tecnico.usuarioId)) nuevosErrores.tecnicoCodigo = 'Selecciona una ficha técnica disponible.'
    if (Object.keys(nuevosErrores).length) {
      setErrores(nuevosErrores)
      requestAnimationFrame(() => formulario.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    const payload: DatosUsuario = { nombreUsuario, correo: correo || null, contrasena, rol, ...(rol === 'tecnico' ? { tecnicoCodigo } : {}) }
    setGuardando(true)
    setErrorOperacion('')
    try {
      const nuevo = await registrarUsuario(payload)
      setUsuarios((actuales) => [...actuales, nuevo].sort((a, b) => a.nombreUsuario.localeCompare(b.nombreUsuario)))
      setAviso(`La cuenta ${nuevo.nombreUsuario} fue creada con el rol ${etiquetaRol(rol)}.`)
      cerrarFormulario()
    } catch (motivo) {
      setErrorOperacion(motivo instanceof Error ? motivo.message : 'No se pudo crear el usuario.')
    } finally { setGuardando(false) }
  }

  async function cambiarEstado(usuario: UsuarioAdmin) {
    setGuardando(true)
    try {
      const actualizado = await cambiarEstadoUsuario(usuario)
      setUsuarios((actuales) => actuales.map((item) => item.id === actualizado.id ? actualizado : item))
      setAviso(`${actualizado.nombreUsuario} fue ${actualizado.activo ? 'reactivado' : 'desactivado'}.`)
    } catch (motivo) {
      setAviso(motivo instanceof Error ? motivo.message : 'No se pudo cambiar el estado del usuario.')
    } finally { setGuardando(false) }
  }

  const activos = usuarios.filter((usuario) => usuario.activo).length
  const fichasDisponibles = tecnicos.filter((tecnico) => tecnico.activo && !tecnico.usuarioId)
  if (cargando || errorCarga) return (
    <main className="sales-shell clients-shell users-shell">
      <NavegacionAdmin activo="usuarios" alCambiar={alCambiarModulo} alSalir={alSalir} iconosSvg />
      <section className="sales-workspace clients-workspace">
        <header className="sales-topbar clients-topbar"><div><h1>Usuarios</h1><span>Accesos y permisos del equipo</span></div><button className="exit-dashboard" type="button" onClick={alSalir}>Salir</button></header>
        <div className="clients-empty" role={errorCarga ? 'alert' : 'status'}><b>{cargando ? 'Cargando usuarios...' : 'No se pudo conectar con la API.'}</b>{errorCarga && <><span>{errorCarga}</span><button type="button" onClick={() => window.location.reload()}>Reintentar</button></>}</div>
      </section>
    </main>
  )

  return (
    <main className="sales-shell clients-shell users-shell">
      <NavegacionAdmin activo="usuarios" alCambiar={alCambiarModulo} alSalir={alSalir} iconosSvg />
      <section className="sales-workspace clients-workspace">
        <header className="sales-topbar clients-topbar">
          <div><h1>Usuarios</h1><span>{activos} cuentas activas · acceso protegido por roles</span></div>
          <div className="sales-top-actions"><button type="button" onClick={() => { setRolSeleccionado('editor'); setFormularioAbierto(true) }}>+ Crear usuario</button><button className="exit-dashboard" type="button" onClick={alSalir}>Salir</button></div>
        </header>
        <div className="inventory-toolbar clients-toolbar">
          <label className="inventory-search"><span>Buscar</span><input value={busqueda} onChange={(evento) => setBusqueda(evento.target.value)} placeholder="Usuario, correo o rol" /></label>
          <div className="status-filters" aria-label="Filtrar usuarios">{(['Activos', 'Inactivos', 'Todos'] as Filtro[]).map((opcion) => <button className={filtro === opcion ? 'active' : ''} aria-pressed={filtro === opcion} type="button" key={opcion} onClick={() => setFiltro(opcion)}>{opcion}</button>)}</div>
        </div>
        {aviso && <div className="dashboard-notice" role="status"><span>{aviso}</span><button type="button" onClick={() => setAviso('')}>Cerrar</button></div>}
        <section className="clients-table-wrap" aria-labelledby="tabla-usuarios-titulo">
          <div className="clients-table-heading"><div><h2 id="tabla-usuarios-titulo">Cuentas del equipo</h2><p>{filtrados.length} {filtrados.length === 1 ? 'cuenta visible' : 'cuentas visibles'}</p></div><span>Cada persona debe usar su propia cuenta.</span></div>
          {filtrados.length ? <table className="clients-table users-table">
            <caption className="sr-only">Usuarios registrados, sus roles, permisos y estado</caption>
            <thead><tr><th scope="col">Usuario</th><th scope="col">Rol</th><th scope="col">Permisos</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead>
            <tbody>{filtrados.map((usuario) => <tr key={usuario.id} className={!usuario.activo ? 'inactive' : ''}>
              <th scope="row"><span className="client-identity"><span className="client-initials" aria-hidden="true">{usuario.nombreUsuario.slice(0, 2).toUpperCase()}</span><span><b>{usuario.nombreUsuario}</b><small>{usuario.correo || 'Sin correo de recuperación'}</small></span></span></th>
              <td data-label="Rol"><span className={`user-role user-role--${usuario.roles[0]}`}>{usuario.roles.map(etiquetaRol).join(', ')}</span></td>
              <td data-label="Permisos"><span className="user-permissions">{usuario.permisos.length} permisos</span><small>{usuario.permisos.join(', ') || 'Acceso limitado'}</small></td>
              <td data-label="Estado"><span className={`user-status ${usuario.activo ? 'is-active' : ''}`}>{usuario.activo ? 'Activa' : 'Inactiva'}</span></td>
              <td data-label="Acciones"><div className="client-actions"><button className="client-state-action" type="button" disabled={guardando || usuario.id === usuarioActual?.id} title={usuario.id === usuarioActual?.id ? 'No puedes desactivar tu propia cuenta' : undefined} onClick={() => cambiarEstado(usuario)}>{usuario.id === usuarioActual?.id ? 'Sesión actual' : usuario.activo ? 'Desactivar' : 'Reactivar'}</button></div></td>
            </tr>)}</tbody>
          </table> : <div className="clients-empty"><b>No hay usuarios para mostrar.</b><span>Prueba otro filtro o crea una cuenta nueva.</span><button type="button" onClick={() => setFormularioAbierto(true)}>Crear usuario</button></div>}
        </section>
      </section>

      {formularioAbierto && <div className="client-dialog-layer" role="dialog" aria-modal="true" aria-labelledby="user-dialog-title">
        <button className="client-dialog-backdrop" type="button" onClick={cerrarFormulario} aria-label="Cerrar formulario" />
        <section className="client-dialog">
          <header><div><span>Nueva cuenta del equipo</span><h2 id="user-dialog-title">Crear usuario</h2><p>Asigna solo los permisos que la persona necesita para trabajar.</p></div><button type="button" onClick={cerrarFormulario} aria-label="Cerrar formulario"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button></header>
          <form onSubmit={guardar} noValidate>
            {errorOperacion && <p className="client-form-alert" role="alert">{errorOperacion}</p>}
            <label><span>Nombre de usuario *</span><input ref={primerCampoRef} name="nombreUsuario" autoComplete="off" aria-invalid={Boolean(errores.nombreUsuario)} aria-describedby={errores.nombreUsuario ? 'user-name-error' : undefined} />{errores.nombreUsuario && <small id="user-name-error">{errores.nombreUsuario}</small>}</label>
            <label><span>Correo para recuperación</span><input name="correo" type="email" autoComplete="email" aria-invalid={Boolean(errores.correo)} aria-describedby={errores.correo ? 'user-email-error' : 'user-email-help'} />{errores.correo ? <small id="user-email-error">{errores.correo}</small> : <p className="client-field-help" id="user-email-help">Necesario para recuperar la cuenta mediante Gmail.</p>}</label>
            <CampoContrasenaNueva nombre="contrasena" etiqueta="Contraseña temporal *" error={errores.contrasena} />
            <label><span>Rol *</span><select name="rol" value={rolSeleccionado} onChange={(evento) => setRolSeleccionado(evento.target.value as RolUsuario)} aria-invalid={Boolean(errores.rol)}>{rolesUsuario.map((rol) => <option key={rol.id} value={rol.id}>{rol.nombre} — {rol.descripcion}</option>)}</select>{errores.rol && <small>{errores.rol}</small>}</label>
            {rolSeleccionado === 'tecnico' && <label><span>Ficha técnica *</span><select name="tecnicoCodigo" defaultValue="" aria-invalid={Boolean(errores.tecnicoCodigo)} aria-describedby={errores.tecnicoCodigo ? 'user-technician-error' : 'user-technician-help'}><option value="" disabled>{fichasDisponibles.length ? 'Selecciona la ficha del técnico' : 'No hay fichas técnicas disponibles'}</option>{fichasDisponibles.map((tecnico) => <option key={tecnico.codigo} value={tecnico.codigo}>{tecnico.nombre} · {tecnico.codigo} · {tecnico.especialidad}</option>)}</select>{errores.tecnicoCodigo ? <small id="user-technician-error">{errores.tecnicoCodigo}</small> : <p className="client-field-help" id="user-technician-help">La cuenta verá únicamente los trabajos asignados a esta ficha.</p>}</label>}
            <aside className="user-security-note"><b>Importante</b><p>Propietario tiene control total. Para el trabajo diario, usa Editor o Redactor.</p></aside>
            <div className="client-form-actions"><button type="button" onClick={cerrarFormulario}>Cancelar</button><button type="submit" disabled={guardando}>{guardando ? 'Creando...' : 'Crear usuario'}</button></div>
          </form>
        </section>
      </div>}
    </main>
  )
}
