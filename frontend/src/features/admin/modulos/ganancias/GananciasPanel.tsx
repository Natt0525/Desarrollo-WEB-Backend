import { useEffect, useMemo, useRef, useState } from 'react'
import { tienePermisoSesion } from '../../compartido/api'
import { NavegacionAdmin } from '../../compartido/NavegacionAdmin'
import type { ModuloAdmin } from '../../compartido/tipos'
import '../../compartido/estilos/registros.css'
import { listarClientes } from '../clientes/apiClientes'
import type { Cliente } from '../clientes/modelo'
import { listarTecnicos } from '../tecnicos/apiTecnicos'
import type { Tecnico } from '../tecnicos/modelo'
import { actualizarCapitalGanancia, listarGanancias, registrarGanancia } from './apiGanancias'
import './ganancias.css'
import type { DatosTrabajo, TrabajoDiario } from './modelo'

type Propiedades = { alCambiarModulo: (modulo: ModuloAdmin) => void; alSalir: () => void }
type Errores = Partial<Record<'fecha' | 'tecnico' | 'cliente' | 'trabajo' | 'cobrado' | 'capital', string>>
const moneda = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 })

function hoyLocal() {
  const hoy = new Date()
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`
}

function nombreDia(fecha: string, largo = false) {
  return new Intl.DateTimeFormat('es-BO', largo
    ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
    : { weekday: 'short', day: 'numeric', month: 'short' })
    .format(new Date(`${fecha}T12:00:00`)).replace('.', '')
}

function nombreMes(mes: string) {
  return new Intl.DateTimeFormat('es-BO', { month: 'long', year: 'numeric' }).format(new Date(`${mes}-15T12:00:00`))
}

export default function GananciasPanel({ alCambiarModulo, alSalir }: Propiedades) {
  const puedeGestionar = tienePermisoSesion('ordenes.gestionar')
  const [trabajos, setTrabajos] = useState<TrabajoDiario[]>([])
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([])
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [errorOperacion, setErrorOperacion] = useState('')
  const [mes, setMes] = useState(hoyLocal().slice(0, 7))
  const [fechaSeleccionada, setFechaSeleccionada] = useState('')
  const [formularioAbierto, setFormularioAbierto] = useState(false)
  const [editandoCapital, setEditandoCapital] = useState<TrabajoDiario | null>(null)
  const [capitalEdicion, setCapitalEdicion] = useState('')
  const [errores, setErrores] = useState<Errores>({})
  const [aviso, setAviso] = useState('')
  const [cobradoBorrador, setCobradoBorrador] = useState('')
  const [capitalBorrador, setCapitalBorrador] = useState('')
  const primerCampoRef = useRef<HTMLSelectElement>(null)

  useEffect(() => {
    let vigente = true
    const carga = puedeGestionar
      ? Promise.all([listarGanancias(), listarTecnicos(), listarClientes()])
      : listarGanancias().then((registros) => [registros, [], []] as [TrabajoDiario[], Tecnico[], Cliente[]])
    carga
      .then(([registros, listaTecnicos, listaClientes]) => {
        if (!vigente) return
        setTrabajos(registros); setTecnicos(listaTecnicos); setClientes(listaClientes)
        const ultimoMes = registros.map((item) => item.fecha.slice(0, 7)).sort().at(-1)
        const ultimaFecha = registros.map((item) => item.fecha).sort().at(-1)
        if (ultimoMes) setMes(ultimoMes)
        if (ultimaFecha) setFechaSeleccionada(ultimaFecha)
      })
      .catch((motivo) => { if (vigente) setErrorCarga(motivo instanceof Error ? motivo.message : 'No se pudieron cargar las ganancias.') })
      .finally(() => { if (vigente) setCargando(false) })
    return () => { vigente = false }
  }, [puedeGestionar])

  const trabajosDelMes = useMemo(() => trabajos.filter((item) => item.fecha.startsWith(mes)), [mes, trabajos])
  const dias = useMemo(() => [...new Set(trabajosDelMes.map((item) => item.fecha))].sort().reverse(), [trabajosDelMes])
  const fechaActiva = dias.includes(fechaSeleccionada) ? fechaSeleccionada : (dias[0] ?? '')
  const trabajosDelDia = trabajosDelMes.filter((item) => item.fecha === fechaActiva)
  const totalMensual = trabajosDelMes.reduce((total, item) => total + item.ganancia, 0)
  const totalCobradoDia = trabajosDelDia.reduce((total, item) => total + item.cobrado, 0)
  const totalCapitalDia = trabajosDelDia.reduce((total, item) => total + item.capital, 0)
  const totalGanadoDia = trabajosDelDia.reduce((total, item) => total + item.ganancia, 0)
  const totalComisionDia = trabajosDelDia.reduce((total, item) => total + item.comisionTecnico, 0)
  const tecnicosActivos = tecnicos.filter((item) => item.activo)
  const clientesElegibles = clientes.filter((item) => item.activo && item.modeloCelular)
  const gananciaBorrador = (Number(cobradoBorrador) || 0) - (Number(capitalBorrador) || 0)

  useEffect(() => {
    if (!formularioAbierto) return
    primerCampoRef.current?.focus()
    const cerrarConEscape = (evento: KeyboardEvent) => { if (evento.key === 'Escape') cerrarFormulario() }
    window.addEventListener('keydown', cerrarConEscape)
    return () => window.removeEventListener('keydown', cerrarConEscape)
  }, [formularioAbierto])

  function abrirNuevo() {
    if (!puedeGestionar) return
    setErrores({}); setErrorOperacion(''); setCobradoBorrador(''); setCapitalBorrador(''); setFormularioAbierto(true)
  }
  function cerrarFormulario() { setFormularioAbierto(false); setErrores({}); setErrorOperacion('') }
  function cambiarMes(nuevoMes: string) {
    setMes(nuevoMes)
    setFechaSeleccionada(trabajos.filter((item) => item.fecha.startsWith(nuevoMes)).map((item) => item.fecha).sort().at(-1) ?? '')
  }

  async function guardar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!puedeGestionar) return
    const formulario = new FormData(evento.currentTarget)
    const fecha = String(formulario.get('fecha') ?? '')
    const tecnicoCodigo = String(formulario.get('tecnico') ?? '')
    const clienteCodigo = String(formulario.get('cliente') ?? '')
    const trabajo = String(formulario.get('trabajo') ?? '').trim()
    const cobradoTexto = String(formulario.get('cobrado') ?? '')
    const capitalTexto = String(formulario.get('capital') ?? '')
    const cobrado = Number(cobradoTexto); const capital = Number(capitalTexto)
    const nuevosErrores: Errores = {}
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) nuevosErrores.fecha = 'Selecciona la fecha del trabajo.'
    if (!tecnicosActivos.some((item) => item.codigo === tecnicoCodigo)) nuevosErrores.tecnico = 'Selecciona un técnico activo.'
    if (!clientesElegibles.some((item) => item.id === clienteCodigo)) nuevosErrores.cliente = 'Selecciona un celular registrado en Clientes.'
    if (trabajo.length < 3) nuevosErrores.trabajo = 'Describe brevemente el trabajo.'
    if (cobradoTexto === '' || !Number.isFinite(cobrado) || cobrado < 0) nuevosErrores.cobrado = 'Ingresa un monto cobrado válido.'
    if (capitalTexto === '' || !Number.isFinite(capital) || capital < 0) nuevosErrores.capital = 'Ingresa un capital válido.'
    if (Object.keys(nuevosErrores).length) {
      setErrores(nuevosErrores)
      requestAnimationFrame(() => evento.currentTarget.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    const datos: DatosTrabajo = { fecha, tecnicoCodigo, clienteCodigo, trabajo, cobrado, capital }
    setGuardando(true); setErrorOperacion('')
    try {
      const nuevo = await registrarGanancia(datos)
      setTrabajos((actuales) => [nuevo, ...actuales]); setMes(fecha.slice(0, 7)); setFechaSeleccionada(fecha)
      setAviso(`Trabajo ${nuevo.ordenCodigo} registrado. Ganancia: Bs ${moneda.format(nuevo.ganancia)}.`)
      cerrarFormulario()
    } catch (motivo) { setErrorOperacion(motivo instanceof Error ? motivo.message : 'No se pudo registrar el trabajo.') }
    finally { setGuardando(false) }
  }

  function abrirCorreccion(item: TrabajoDiario) {
    if (!puedeGestionar) return
    setEditandoCapital(item); setCapitalEdicion(String(item.capital)); setErrorOperacion('')
  }
  async function guardarCapital(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!puedeGestionar || !editandoCapital) return
    const capital = Number(capitalEdicion)
    if (capitalEdicion === '' || !Number.isFinite(capital) || capital < 0) { setErrorOperacion('Ingresa un capital válido.'); return }
    setGuardando(true); setErrorOperacion('')
    try {
      const actualizado = await actualizarCapitalGanancia(editandoCapital.id, capital)
      setTrabajos((actuales) => actuales.map((item) => item.id === actualizado.id ? actualizado : item))
      setAviso(`El capital de ${actualizado.ordenCodigo} fue corregido. Ganancia: Bs ${moneda.format(actualizado.ganancia)}.`)
      setEditandoCapital(null)
    } catch (motivo) { setErrorOperacion(motivo instanceof Error ? motivo.message : 'No se pudo corregir el capital.') }
    finally { setGuardando(false) }
  }

  if (cargando || errorCarga) return (
    <main className={`sales-shell clients-shell earnings-shell${puedeGestionar ? '' : ' earnings-readonly'}`}>
      <NavegacionAdmin activo="ganancias" alCambiar={alCambiarModulo} alSalir={alSalir} iconosSvg />
      <section className="sales-workspace clients-workspace">
        <header className="sales-topbar clients-topbar"><div><h1>Ganancias</h1><span>Trabajos, pagos y comisiones persistentes</span></div><button className="exit-dashboard" type="button" onClick={alSalir}>Salir</button></header>
        <div className="clients-empty" role={errorCarga ? 'alert' : 'status'}><b>{cargando ? 'Cargando ganancias…' : 'No se pudo conectar con la API.'}</b>{errorCarga && <><span>{errorCarga}</span><button type="button" onClick={() => window.location.reload()}>Reintentar</button></>}</div>
      </section>
    </main>
  )

  return (
    <main className={`sales-shell clients-shell earnings-shell${puedeGestionar ? '' : ' earnings-readonly'}`}>
      <NavegacionAdmin activo="ganancias" alCambiar={alCambiarModulo} alSalir={alSalir} iconosSvg />
      <section className="sales-workspace clients-workspace">
        <header className="sales-topbar clients-topbar"><div><h1>Ganancias</h1><span>Elige un mes, abre un día y revisa los trabajos registrados</span></div><div className="sales-top-actions"><button type="button" onClick={abrirNuevo}>+ Registrar trabajo</button><button className="exit-dashboard" type="button" onClick={alSalir}>Salir</button></div></header>
        <div className="earnings-toolbar"><label className="earnings-month"><span>1. Selecciona el mes</span><input type="month" value={mes} onChange={(evento) => cambiarMes(evento.target.value)} /></label><div className="monthly-total" aria-live="polite"><span>Ganancia acumulada del mes · {nombreMes(mes)}</span><strong>Bs {moneda.format(totalMensual)}</strong><small>{trabajosDelMes.length} {trabajosDelMes.length === 1 ? 'trabajo registrado' : 'trabajos registrados'}</small></div></div>
        {aviso && <div className="dashboard-notice" role="status"><span>{aviso}</span><button type="button" onClick={() => setAviso('')}>Cerrar</button></div>}
        {dias.length ? <div className="earnings-layout">
          <aside className="day-list" aria-label="Días con trabajos"><h2>2. Selecciona un día</h2><div className="day-list-buttons">{dias.map((fecha) => { const lista = trabajosDelMes.filter((item) => item.fecha === fecha); const ganado = lista.reduce((total, item) => total + item.ganancia, 0); return <button type="button" className={fechaActiva === fecha ? 'active' : ''} aria-pressed={fechaActiva === fecha} key={fecha} onClick={() => setFechaSeleccionada(fecha)}><span><span>{nombreDia(fecha)}</span><small>{lista.length} {lista.length === 1 ? 'trabajo' : 'trabajos'}</small></span><b>Bs {moneda.format(ganado)}</b></button> })}</div></aside>
          <section className="earnings-sheet" aria-labelledby="planilla-dia-titulo">
            <header><div><p className="earnings-step">3. Planilla del día</p><h2 id="planilla-dia-titulo">{nombreDia(fechaActiva, true)}</h2><p>La ganancia es lo cobrado menos el capital. La comisión técnica es 50 % de la ganancia positiva.</p></div><div className="daily-gain"><span>Ganancia del día</span><strong>Bs {moneda.format(totalGanadoDia)}</strong></div></header>
            <div className="earnings-table-scroll"><table className="earnings-table"><caption className="sr-only">Planilla de trabajos del {nombreDia(fechaActiva, true)}</caption><thead><tr><th scope="col">Orden</th><th scope="col">Técnico</th><th scope="col">Trabajo</th><th scope="col">Modelo</th><th className="money" scope="col">Cobrado</th><th className="money" scope="col">Capital</th><th className="money" scope="col">Ganado</th><th className="money" scope="col">Comisión 50 %</th><th scope="col">Acción</th></tr></thead>
              <tbody>{trabajosDelDia.map((item) => <tr key={item.id}><th scope="row" data-label="Orden">{item.ordenCodigo}</th><td data-label="Técnico">{item.tecnicoNombre}</td><td data-label="Trabajo">{item.trabajo}</td><td data-label="Modelo"><span className="earning-client-model"><b>{item.modelo}</b><small>{item.clienteNombre}</small></span></td><td className="money" data-label="Cobrado">Bs {moneda.format(item.cobrado)}</td><td className="money" data-label="Capital">Bs {moneda.format(item.capital)}</td><td className="money gain" data-label="Ganado">Bs {moneda.format(item.ganancia)}</td><td className="money" data-label="Comisión 50 %">Bs {moneda.format(item.comisionTecnico)}</td><td data-label="Acción"><button className="earning-correct-button" type="button" onClick={() => abrirCorreccion(item)}>Corregir capital</button></td></tr>)}</tbody>
              <tfoot><tr><th colSpan={4} scope="row">Total del día</th><td className="money" data-label="Cobrado">Bs {moneda.format(totalCobradoDia)}</td><td className="money" data-label="Capital">Bs {moneda.format(totalCapitalDia)}</td><td className="money gain" data-label="Ganado">Bs {moneda.format(totalGanadoDia)}</td><td className="money" data-label="Comisión">Bs {moneda.format(totalComisionDia)}</td><td /></tr></tfoot></table></div>
          </section>
        </div> : <div className="earnings-sheet earnings-empty"><b>No hay trabajos registrados en este mes.</b><span>Registra el primer trabajo para crear la planilla diaria.</span></div>}
      </section>

      {formularioAbierto && <div className="client-dialog-layer" role="dialog" aria-modal="true" aria-labelledby="earning-dialog-title"><button className="client-dialog-backdrop" type="button" onClick={cerrarFormulario} aria-label="Cerrar formulario" /><section className="client-dialog"><header><div><span>Nueva orden terminada</span><h2 id="earning-dialog-title">Registrar trabajo</h2><p>El registro crea la orden, el trabajo, el pago y la comisión técnica.</p></div><button type="button" onClick={cerrarFormulario} aria-label="Cerrar formulario"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button></header>
        <form className="earning-form" onSubmit={guardar} noValidate>{Object.keys(errores).length > 0 && <p className="client-form-alert" role="alert">Revisa los campos marcados para guardar.</p>}{errorOperacion && <p className="client-form-alert" role="alert">{errorOperacion}</p>}
          <fieldset className="earning-form-section"><legend><span>1</span><span><b>Equipo y trabajo</b><small>Selecciona un celular que ya está registrado.</small></span></legend><label><span>Cliente y celular *</span><select ref={primerCampoRef} name="cliente" defaultValue="" aria-invalid={Boolean(errores.cliente)}><option value="" disabled>{clientesElegibles.length ? 'Selecciona un celular registrado' : 'No hay clientes activos con celular'}</option>{clientesElegibles.map((item) => <option value={item.id} key={item.id}>{item.nombre} · {item.modeloCelular}</option>)}</select>{errores.cliente ? <small>{errores.cliente}</small> : <p className="client-field-help">Solo aparecen celulares registrados en Clientes.</p>}</label><label><span>Trabajo realizado *</span><input name="trabajo" placeholder="Ej. Cambio de pantalla" aria-invalid={Boolean(errores.trabajo)} />{errores.trabajo && <small>{errores.trabajo}</small>}</label></fieldset>
          <fieldset className="earning-form-section"><legend><span>2</span><span><b>Responsable y fecha</b><small>Indica quién hizo el trabajo y cuándo.</small></span></legend><div className="earning-form-grid"><label><span>Técnico *</span><select name="tecnico" defaultValue="" aria-invalid={Boolean(errores.tecnico)}><option value="" disabled>{tecnicosActivos.length ? 'Selecciona un técnico' : 'No hay técnicos activos'}</option>{tecnicosActivos.map((item) => <option value={item.codigo} key={item.codigo}>{item.nombre} · {item.especialidad}</option>)}</select>{errores.tecnico && <small>{errores.tecnico}</small>}</label><label><span>Fecha del trabajo *</span><input name="fecha" type="date" defaultValue={fechaActiva || hoyLocal()} aria-invalid={Boolean(errores.fecha)} />{errores.fecha && <small>{errores.fecha}</small>}</label></div></fieldset>
          <fieldset className="earning-form-section"><legend><span>3</span><span><b>Montos</b><small>El capital puede corregirse después si el gasto cambia.</small></span></legend><div className="earning-form-grid"><label><span>Cobrado al cliente (Bs) *</span><input name="cobrado" type="number" inputMode="decimal" min="0" step="0.01" value={cobradoBorrador} onChange={(evento) => setCobradoBorrador(evento.target.value)} aria-invalid={Boolean(errores.cobrado)} />{errores.cobrado && <small>{errores.cobrado}</small>}</label><label><span>Capital o gasto (Bs) *</span><input name="capital" type="number" inputMode="decimal" min="0" step="0.01" value={capitalBorrador} onChange={(evento) => setCapitalBorrador(evento.target.value)} aria-invalid={Boolean(errores.capital)} />{errores.capital && <small>{errores.capital}</small>}</label></div><div className={`earning-form-result ${gananciaBorrador < 0 ? 'negative' : ''}`} aria-live="polite"><span>Ganancia calculada</span><strong>Bs {moneda.format(gananciaBorrador)}</strong><small>Cobrado − Capital</small></div></fieldset>
          <div className="client-form-actions"><button type="button" onClick={cerrarFormulario}>Cancelar</button><button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar trabajo'}</button></div><p className="client-form-note">El trabajo y sus montos se guardan en la base de datos.</p>
        </form></section></div>}

      {editandoCapital && <div className="client-dialog-layer" role="dialog" aria-modal="true" aria-labelledby="capital-dialog-title"><button className="client-dialog-backdrop" type="button" onClick={() => setEditandoCapital(null)} aria-label="Cerrar corrección" /><section className="client-dialog earning-capital-dialog"><header><div><span>{editandoCapital.ordenCodigo}</span><h2 id="capital-dialog-title">Corregir capital</h2><p>La ganancia y la comisión del técnico se recalcularán automáticamente.</p></div><button type="button" onClick={() => setEditandoCapital(null)} aria-label="Cerrar corrección"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button></header><form onSubmit={guardarCapital} noValidate>{errorOperacion && <p className="client-form-alert" role="alert">{errorOperacion}</p>}<label><span>Capital o gasto (Bs) *</span><input autoFocus type="number" inputMode="decimal" min="0" step="0.01" value={capitalEdicion} onChange={(evento) => setCapitalEdicion(evento.target.value)} /></label><div className="client-form-actions"><button type="button" onClick={() => setEditandoCapital(null)}>Cancelar</button><button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar corrección'}</button></div></form></section></div>}
    </main>
  )
}
