import { useEffect, useMemo, useRef, useState } from 'react'
import { NavegacionAdmin } from '../../compartido/NavegacionAdmin'
import type { ModuloAdmin } from '../../compartido/tipos'
import '../../compartido/estilos/registros.css'
import { actualizarTecnico, cambiarEstadoTecnico, listarTecnicos, registrarTecnico } from './apiTecnicos'
import { especialidadesTecnicas, type DatosTecnico, type EspecialidadTecnica, type Tecnico } from './modelo'

type Propiedades = {
  alCambiarModulo: (modulo: ModuloAdmin) => void
  alSalir: () => void
}

type Errores = Partial<Record<'nombre' | 'cargo' | 'especialidad', string>>
type Filtro = 'Activos' | 'Inactivos' | 'Todos'

export default function TecnicosPanel({ alCambiarModulo, alSalir }: Propiedades) {
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([])
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [errorOperacion, setErrorOperacion] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('Activos')
  const [formularioAbierto, setFormularioAbierto] = useState(false)
  const [editando, setEditando] = useState<Tecnico | null>(null)
  const [errores, setErrores] = useState<Errores>({})
  const [aviso, setAviso] = useState('')
  const primerCampoRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let vigente = true
    listarTecnicos()
      .then((registros) => { if (vigente) setTecnicos(registros) })
      .catch((motivo) => {
        if (vigente) setErrorCarga(motivo instanceof Error ? motivo.message : 'No se pudieron cargar los técnicos.')
      })
      .finally(() => { if (vigente) setCargando(false) })
    return () => { vigente = false }
  }, [])

  const filtrados = useMemo(() => {
    const termino = busqueda.trim().toLocaleLowerCase('es')
    return tecnicos.filter((tecnico) => {
      const coincideEstado = filtro === 'Todos' || (filtro === 'Activos' ? tecnico.activo : !tecnico.activo)
      const contenido = `${tecnico.codigo} ${tecnico.nombre} ${tecnico.cargo} ${tecnico.especialidad}`.toLocaleLowerCase('es')
      return coincideEstado && (!termino || contenido.includes(termino))
    })
  }, [busqueda, filtro, tecnicos])

  function cerrarFormulario() {
    setFormularioAbierto(false)
    setEditando(null)
    setErrores({})
    setErrorOperacion('')
  }

  useEffect(() => {
    if (!formularioAbierto) return
    primerCampoRef.current?.focus()
    const cerrarConEscape = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') cerrarFormulario()
    }
    window.addEventListener('keydown', cerrarConEscape)
    return () => window.removeEventListener('keydown', cerrarConEscape)
  }, [formularioAbierto])

  function abrirNuevo() {
    setEditando(null)
    setErrores({})
    setFormularioAbierto(true)
  }

  function abrirEdicion(tecnico: Tecnico) {
    setEditando(tecnico)
    setErrores({})
    setFormularioAbierto(true)
  }

  async function guardar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const datos = new FormData(evento.currentTarget)
    const nombre = String(datos.get('nombre') ?? '').trim()
    const cargo = String(datos.get('cargo') ?? '').trim()
    const especialidad = String(datos.get('especialidad') ?? '') as EspecialidadTecnica
    const nuevosErrores: Errores = {}

    if (nombre.length < 3) nuevosErrores.nombre = 'Escribe el nombre completo del técnico.'
    if (cargo.length < 3) nuevosErrores.cargo = 'Escribe el cargo del técnico.'
    if (!especialidadesTecnicas.includes(especialidad)) nuevosErrores.especialidad = 'Selecciona una especialidad válida.'

    if (Object.keys(nuevosErrores).length) {
      setErrores(nuevosErrores)
      requestAnimationFrame(() => evento.currentTarget.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }

    const payload: DatosTecnico = { nombre, cargo, especialidad }
    setGuardando(true)
    setErrorOperacion('')
    try {
      if (editando) {
        const actualizado = await actualizarTecnico(editando.codigo, payload)
        setTecnicos((actuales) => actuales.map((tecnico) => tecnico.codigo === actualizado.codigo ? actualizado : tecnico))
        setAviso(`Los datos de ${nombre} fueron actualizados en la base de datos.`)
      } else {
        const nuevo = await registrarTecnico(payload)
        setTecnicos((actuales) => [nuevo, ...actuales])
        setAviso(`${nombre} fue registrado en la base de datos.`)
      }
      cerrarFormulario()
    } catch (motivo) {
      setErrorOperacion(motivo instanceof Error ? motivo.message : 'No se pudo guardar el técnico.')
    } finally {
      setGuardando(false)
    }
  }

  async function cambiarEstado(tecnico: Tecnico) {
    try {
      const actualizado = await cambiarEstadoTecnico(tecnico)
      setTecnicos((actuales) => actuales.map((item) => item.codigo === actualizado.codigo ? actualizado : item))
      setAviso(tecnico.activo ? `${tecnico.nombre} fue desactivado. Puedes recuperarlo desde Inactivos.` : `${tecnico.nombre} fue reactivado.`)
    } catch (motivo) {
      setAviso(motivo instanceof Error ? motivo.message : 'No se pudo cambiar el estado del técnico.')
    }
  }

  const activos = tecnicos.filter((tecnico) => tecnico.activo).length

  if (cargando || errorCarga) {
    return (
      <main className="sales-shell clients-shell">
        <NavegacionAdmin activo="tecnicos" alCambiar={alCambiarModulo} alSalir={alSalir} iconosSvg />
        <section className="sales-workspace clients-workspace">
          <header className="sales-topbar clients-topbar"><div><h1>Técnicos</h1><span>Datos persistentes de bdtecnico2</span></div><button className="exit-dashboard" type="button" onClick={alSalir}>Salir</button></header>
          <div className="clients-empty" role={errorCarga ? 'alert' : 'status'}>
            <b>{cargando ? 'Cargando técnicos…' : 'No se pudo conectar con la API.'}</b>
            {errorCarga && <><span>{errorCarga}</span><button type="button" onClick={() => window.location.reload()}>Reintentar</button></>}
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className="sales-shell clients-shell">
      <NavegacionAdmin activo="tecnicos" alCambiar={alCambiarModulo} alSalir={alSalir} iconosSvg />

      <section className="sales-workspace clients-workspace">
        <header className="sales-topbar clients-topbar">
          <div><h1>Técnicos</h1><span>{activos} técnicos activos · datos persistentes</span></div>
          <div className="sales-top-actions"><button type="button" onClick={abrirNuevo}>+ Registrar técnico</button><button className="exit-dashboard" type="button" onClick={alSalir}>Salir</button></div>
        </header>

        <div className="inventory-toolbar clients-toolbar">
          <label className="inventory-search"><span>Buscar</span><input value={busqueda} onChange={(evento) => setBusqueda(evento.target.value)} placeholder="Nombre, código, cargo o especialidad" /></label>
          <div className="status-filters" aria-label="Filtrar técnicos">
            {(['Activos', 'Inactivos', 'Todos'] as Filtro[]).map((opcion) => <button className={filtro === opcion ? 'active' : ''} aria-pressed={filtro === opcion} type="button" key={opcion} onClick={() => setFiltro(opcion)}>{opcion}</button>)}
          </div>
        </div>

        {aviso && <div className="dashboard-notice" role="status"><span>{aviso}</span><button type="button" onClick={() => setAviso('')}>Cerrar</button></div>}

        <section className="clients-table-wrap" aria-labelledby="tabla-tecnicos-titulo">
          <div className="clients-table-heading"><div><h2 id="tabla-tecnicos-titulo">Listado de técnicos</h2><p>{filtrados.length} {filtrados.length === 1 ? 'registro visible' : 'registros visibles'}</p></div><span>Datos básicos del personal del taller.</span></div>
          {filtrados.length ? (
            <table className="clients-table">
              <caption className="sr-only">Técnicos registrados por nombre, cargo y especialidad</caption>
              <thead><tr><th scope="col">Técnico</th><th scope="col">Código</th><th scope="col">Cargo y especialidad</th><th scope="col">Acciones</th></tr></thead>
              <tbody>{filtrados.map((tecnico) => (
                <tr key={tecnico.codigo} className={!tecnico.activo ? 'inactive' : ''}>
                  <th scope="row" data-label="Técnico"><span className="client-initials" aria-hidden="true">{tecnico.nombre.split(/\s+/).slice(0, 2).map((parte) => parte[0]).join('').toUpperCase()}</span><span><b>{tecnico.nombre}</b><small>Desde {tecnico.fechaRegistro}</small></span></th>
                  <td data-label="Código"><b>{tecnico.codigo}</b></td>
                  <td data-label="Cargo y especialidad"><b>{tecnico.cargo}</b><br /><span className="empty-value">{tecnico.especialidad}</span></td>
                  <td data-label="Acciones"><div className="client-actions"><button type="button" onClick={() => abrirEdicion(tecnico)}>Editar</button><button className="client-state-action" type="button" disabled={guardando} onClick={() => cambiarEstado(tecnico)}>{tecnico.activo ? 'Desactivar' : 'Reactivar'}</button></div></td>
                </tr>
              ))}</tbody>
            </table>
          ) : <div className="clients-empty"><b>No hay técnicos para mostrar.</b><span>Prueba otra búsqueda o registra un técnico nuevo.</span><button type="button" onClick={abrirNuevo}>Registrar técnico</button></div>}
        </section>
      </section>

      {formularioAbierto && (
        <div className="client-dialog-layer" role="dialog" aria-modal="true" aria-labelledby="technician-dialog-title">
          <button className="client-dialog-backdrop" type="button" onClick={cerrarFormulario} aria-label="Cerrar formulario" />
          <section className="client-dialog">
            <header><div><span>{editando ? editando.codigo : 'Código automático'}</span><h2 id="technician-dialog-title">{editando ? 'Editar técnico' : 'Registrar técnico'}</h2><p>Datos básicos del personal. El código se genera automáticamente con el formato TEC001.</p></div><button type="button" onClick={cerrarFormulario} aria-label="Cerrar formulario"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button></header>
            <form onSubmit={guardar} noValidate>
              {errorOperacion && <p className="client-form-alert" role="alert">{errorOperacion}</p>}
              {Object.keys(errores).length > 0 && <p className="client-form-alert" role="alert">Revisa los campos marcados para guardar.</p>}
              <label><span>Nombre completo *</span><input ref={primerCampoRef} name="nombre" autoComplete="name" defaultValue={editando?.nombre} aria-invalid={Boolean(errores.nombre)} aria-describedby={errores.nombre ? 'technician-name-error' : undefined} />{errores.nombre && <small id="technician-name-error">{errores.nombre}</small>}</label>
              <label><span>Cargo *</span><input name="cargo" defaultValue={editando?.cargo} placeholder="Ej. Técnico senior" aria-invalid={Boolean(errores.cargo)} aria-describedby={errores.cargo ? 'technician-role-error' : undefined} />{errores.cargo && <small id="technician-role-error">{errores.cargo}</small>}</label>
              <label><span>Especialidad *</span><select name="especialidad" defaultValue={editando?.especialidad ?? ''} aria-invalid={Boolean(errores.especialidad)} aria-describedby={errores.especialidad ? 'technician-specialty-error' : undefined}><option value="" disabled>Selecciona una especialidad</option>{especialidadesTecnicas.map((especialidad) => <option key={especialidad}>{especialidad}</option>)}</select>{errores.especialidad && <small id="technician-specialty-error">{errores.especialidad}</small>}</label>
              <div className="client-form-actions"><button type="button" onClick={cerrarFormulario}>Cancelar</button><button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Guardar técnico'}</button></div>
              <p className="client-form-note">El registro se guardará en la base de datos.</p>
            </form>
          </section>
        </div>
      )}
    </main>
  )
}
