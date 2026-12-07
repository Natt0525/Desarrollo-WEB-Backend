import { useEffect, useMemo, useRef, useState } from 'react'
import { NavegacionAdmin } from '../../compartido/NavegacionAdmin'
import { useEstadoTemporal } from '../../compartido/estadoTemporal'
import type { ModuloAdmin } from '../../compartido/tipos'
import '../../compartido/estilos/registros.css'
import { clientesIniciales } from '../clientes/datosClientes'
import { tecnicosIniciales } from '../tecnicos/datosTecnicos'
import { trabajosIniciales } from './datosGanancias'
import './ganancias.css'
import type { TrabajoDiario } from './modelo'

type Propiedades = {
  alCambiarModulo: (modulo: ModuloAdmin) => void
  alSalir: () => void
}

type Errores = Partial<Record<'fecha' | 'tecnico' | 'cliente' | 'trabajo' | 'cobrado' | 'capital', string>>

const moneda = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 })

function hoyLocal() {
  const hoy = new Date()
  const mes = String(hoy.getMonth() + 1).padStart(2, '0')
  const dia = String(hoy.getDate()).padStart(2, '0')
  return `${hoy.getFullYear()}-${mes}-${dia}`
}

function nombreDia(fecha: string, largo = false) {
  return new Intl.DateTimeFormat('es-BO', largo
    ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
    : { weekday: 'short', day: 'numeric', month: 'short' })
    .format(new Date(`${fecha}T12:00:00`))
    .replace('.', '')
}

function nombreMes(mes: string) {
  return new Intl.DateTimeFormat('es-BO', { month: 'long', year: 'numeric' })
    .format(new Date(`${mes}-15T12:00:00`))
}

function siguienteId(trabajos: TrabajoDiario[]) {
  const mayor = trabajos.reduce((actual, trabajo) => Math.max(actual, Number(trabajo.id.replace(/\D/g, '')) || 0), 0)
  return `TR-${String(mayor + 1).padStart(3, '0')}`
}

export default function GananciasPanel({ alCambiarModulo, alSalir }: Propiedades) {
  const [trabajos, setTrabajos] = useEstadoTemporal('ganancias', trabajosIniciales)
  const [tecnicos] = useEstadoTemporal('tecnicos', tecnicosIniciales)
  const [clientes] = useEstadoTemporal('clientes', clientesIniciales)
  const mesInicial = trabajos.map((trabajo) => trabajo.fecha.slice(0, 7)).sort().at(-1) ?? hoyLocal().slice(0, 7)
  const [mes, setMes] = useState(mesInicial)
  const [fechaSeleccionada, setFechaSeleccionada] = useState(() => trabajos.filter((trabajo) => trabajo.fecha.startsWith(mesInicial)).map((trabajo) => trabajo.fecha).sort().at(-1) ?? '')
  const [formularioAbierto, setFormularioAbierto] = useState(false)
  const [errores, setErrores] = useState<Errores>({})
  const [aviso, setAviso] = useState('')
  const [cobradoBorrador, setCobradoBorrador] = useState('')
  const [capitalBorrador, setCapitalBorrador] = useState('')
  const primerCampoRef = useRef<HTMLSelectElement>(null)

  const trabajosDelMes = useMemo(() => trabajos.filter((trabajo) => trabajo.fecha.startsWith(mes)), [mes, trabajos])
  const dias = useMemo(() => [...new Set(trabajosDelMes.map((trabajo) => trabajo.fecha))].sort().reverse(), [trabajosDelMes])
  const fechaActiva = dias.includes(fechaSeleccionada) ? fechaSeleccionada : (dias[0] ?? '')
  const trabajosDelDia = trabajosDelMes.filter((trabajo) => trabajo.fecha === fechaActiva)
  const totalMensual = trabajosDelMes.reduce((total, trabajo) => total + trabajo.cobrado - trabajo.capital, 0)
  const totalCobradoDia = trabajosDelDia.reduce((total, trabajo) => total + trabajo.cobrado, 0)
  const totalCapitalDia = trabajosDelDia.reduce((total, trabajo) => total + trabajo.capital, 0)
  const totalGanadoDia = totalCobradoDia - totalCapitalDia
  const tecnicosActivos = tecnicos.filter((tecnico) => tecnico.activo)
  const nombresTecnicos = new Map(tecnicos.map((tecnico) => [tecnico.codigo, tecnico.nombre]))
  const clientesElegibles = clientes.filter((cliente) => cliente.activo && cliente.modeloCelular)
  const clientesPorId = new Map(clientes.map((cliente) => [cliente.id, cliente]))
  const gananciaBorrador = (Number(cobradoBorrador) || 0) - (Number(capitalBorrador) || 0)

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
    setErrores({})
    setCobradoBorrador('')
    setCapitalBorrador('')
    setFormularioAbierto(true)
  }

  function cerrarFormulario() {
    setFormularioAbierto(false)
    setErrores({})
  }

  function cambiarMes(nuevoMes: string) {
    setMes(nuevoMes)
    const ultimaFecha = trabajos.filter((trabajo) => trabajo.fecha.startsWith(nuevoMes)).map((trabajo) => trabajo.fecha).sort().at(-1) ?? ''
    setFechaSeleccionada(ultimaFecha)
  }

  function guardar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const datos = new FormData(evento.currentTarget)
    const fecha = String(datos.get('fecha') ?? '')
    const tecnicoCodigo = String(datos.get('tecnico') ?? '')
    const clienteId = String(datos.get('cliente') ?? '')
    const trabajo = String(datos.get('trabajo') ?? '').trim()
    const cobradoTexto = String(datos.get('cobrado') ?? '')
    const capitalTexto = String(datos.get('capital') ?? '')
    const cobrado = Number(cobradoTexto)
    const capital = Number(capitalTexto)
    const nuevosErrores: Errores = {}

    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) nuevosErrores.fecha = 'Selecciona la fecha del trabajo.'
    if (!tecnicosActivos.some((tecnico) => tecnico.codigo === tecnicoCodigo)) nuevosErrores.tecnico = 'Selecciona un técnico activo.'
    if (!clientesElegibles.some((cliente) => cliente.id === clienteId)) nuevosErrores.cliente = 'Selecciona un celular registrado en Clientes.'
    if (trabajo.length < 3) nuevosErrores.trabajo = 'Describe brevemente el trabajo.'
    if (cobradoTexto === '' || !Number.isFinite(cobrado) || cobrado < 0) nuevosErrores.cobrado = 'Ingresa un monto cobrado válido.'
    if (capitalTexto === '' || !Number.isFinite(capital) || capital < 0) nuevosErrores.capital = 'Ingresa un capital válido.'

    if (Object.keys(nuevosErrores).length) {
      setErrores(nuevosErrores)
      requestAnimationFrame(() => evento.currentTarget.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }

    setTrabajos((actuales) => [...actuales, { id: siguienteId(actuales), fecha, tecnicoCodigo, clienteId, trabajo, cobrado, capital }])
    setMes(fecha.slice(0, 7))
    setFechaSeleccionada(fecha)
    setAviso(`Trabajo registrado. Ganancia: Bs ${moneda.format(cobrado - capital)}.`)
    cerrarFormulario()
  }

  return (
    <main className="sales-shell clients-shell earnings-shell">
      <NavegacionAdmin activo="ganancias" alCambiar={alCambiarModulo} alSalir={alSalir} iconosSvg />

      <section className="sales-workspace clients-workspace">
        <header className="sales-topbar clients-topbar">
          <div><h1>Ganancias</h1><span>Elige un mes, abre un día y revisa cuánto se ganó</span></div>
          <div className="sales-top-actions"><button type="button" onClick={abrirNuevo}>+ Registrar trabajo</button><button className="exit-dashboard" type="button" onClick={alSalir}>Salir</button></div>
        </header>

        <div className="earnings-toolbar">
          <label className="earnings-month"><span>1. Selecciona el mes</span><input type="month" value={mes} onChange={(evento) => cambiarMes(evento.target.value)} /></label>
          <div className="monthly-total" aria-live="polite"><span>Ganancia acumulada del mes · {nombreMes(mes)}</span><strong>Bs {moneda.format(totalMensual)}</strong><small>{trabajosDelMes.length} {trabajosDelMes.length === 1 ? 'trabajo registrado' : 'trabajos registrados'}</small></div>
        </div>

        {aviso && <div className="dashboard-notice" role="status"><span>{aviso}</span><button type="button" onClick={() => setAviso('')}>Cerrar</button></div>}

        {dias.length ? (
          <div className="earnings-layout">
            <aside className="day-list" aria-label="Días con trabajos"><h2>2. Selecciona un día</h2><div className="day-list-buttons">{dias.map((fecha) => {
              const trabajosFecha = trabajosDelMes.filter((trabajo) => trabajo.fecha === fecha)
              const ganado = trabajosFecha.reduce((total, trabajo) => total + trabajo.cobrado - trabajo.capital, 0)
              return <button type="button" className={fechaActiva === fecha ? 'active' : ''} aria-pressed={fechaActiva === fecha} key={fecha} onClick={() => setFechaSeleccionada(fecha)}><span><span>{nombreDia(fecha)}</span><small>{trabajosFecha.length} {trabajosFecha.length === 1 ? 'trabajo' : 'trabajos'}</small></span><b>Bs {moneda.format(ganado)}</b></button>
            })}</div></aside>

            <section className="earnings-sheet" aria-labelledby="planilla-dia-titulo">
              <header><div><p className="earnings-step">3. Planilla del día</p><h2 id="planilla-dia-titulo">{nombreDia(fechaActiva, true)}</h2><p>La ganancia es lo cobrado menos el capital.</p></div><div className="daily-gain"><span>Ganancia del día</span><strong>Bs {moneda.format(totalGanadoDia)}</strong></div></header>
              <table className="earnings-table">
                <caption className="sr-only">Planilla de trabajos del {nombreDia(fechaActiva, true)}</caption>
                <thead><tr><th scope="col">Número</th><th scope="col">Nombre técnico</th><th scope="col">Trabajo</th><th scope="col">Modelo</th><th className="money" scope="col">Cobrado</th><th className="money" scope="col">Capital</th><th className="money" scope="col">Ganado</th></tr></thead>
                <tbody>{trabajosDelDia.map((item, indice) => {
                  const cliente = clientesPorId.get(item.clienteId)
                  return <tr key={item.id}><th scope="row" data-label="Número">{indice + 1}</th><td data-label="Nombre técnico">{nombresTecnicos.get(item.tecnicoCodigo) ?? item.tecnicoCodigo}</td><td data-label="Trabajo">{item.trabajo}</td><td data-label="Modelo"><span className="earning-client-model"><b>{cliente?.modeloCelular || 'Modelo no disponible'}</b><small>{cliente?.nombre ?? item.clienteId}</small></span></td><td className="money" data-label="Cobrado">Bs {moneda.format(item.cobrado)}</td><td className="money" data-label="Capital">Bs {moneda.format(item.capital)}</td><td className="money gain" data-label="Ganado">Bs {moneda.format(item.cobrado - item.capital)}</td></tr>
                })}</tbody>
                <tfoot><tr><th colSpan={4} scope="row">Total del día</th><td className="money" data-label="Cobrado">Bs {moneda.format(totalCobradoDia)}</td><td className="money" data-label="Capital">Bs {moneda.format(totalCapitalDia)}</td><td className="money gain" data-label="Ganado">Bs {moneda.format(totalGanadoDia)}</td></tr></tfoot>
              </table>
            </section>
          </div>
        ) : <div className="earnings-sheet earnings-empty"><b>No hay trabajos registrados en este mes.</b><span>Registra el primer trabajo para crear la planilla diaria.</span></div>}
      </section>

      {formularioAbierto && (
        <div className="client-dialog-layer" role="dialog" aria-modal="true" aria-labelledby="earning-dialog-title">
          <button className="client-dialog-backdrop" type="button" onClick={cerrarFormulario} aria-label="Cerrar formulario" />
          <section className="client-dialog">
            <header><div><span>Nueva fila de planilla</span><h2 id="earning-dialog-title">Registrar trabajo</h2><p>Completa los tres pasos. La ganancia se calcula automáticamente.</p></div><button type="button" onClick={cerrarFormulario} aria-label="Cerrar formulario"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button></header>
            <form className="earning-form" onSubmit={guardar} noValidate>
              {Object.keys(errores).length > 0 && <p className="client-form-alert" role="alert">Revisa los campos marcados para guardar.</p>}
              <fieldset className="earning-form-section">
                <legend><span>1</span><span><b>Equipo y trabajo</b><small>Selecciona un celular que ya esté registrado.</small></span></legend>
                <label><span>Cliente y celular *</span><select ref={primerCampoRef} name="cliente" defaultValue="" aria-invalid={Boolean(errores.cliente)}><option value="" disabled>{clientesElegibles.length ? 'Selecciona un celular registrado' : 'No hay clientes activos con celular'}</option>{clientesElegibles.map((cliente) => <option value={cliente.id} key={cliente.id}>{cliente.nombre} · {cliente.modeloCelular}</option>)}</select>{errores.cliente ? <small>{errores.cliente}</small> : <p className="client-field-help">Solo aparecen celulares registrados en Clientes.</p>}</label>
                <label><span>Trabajo realizado *</span><input name="trabajo" placeholder="Ej. Cambio de pantalla" aria-invalid={Boolean(errores.trabajo)} />{errores.trabajo && <small>{errores.trabajo}</small>}</label>
              </fieldset>

              <fieldset className="earning-form-section">
                <legend><span>2</span><span><b>Responsable y fecha</b><small>Indica quién hizo el trabajo y cuándo.</small></span></legend>
                <div className="earning-form-grid">
                  <label><span>Nombre técnico *</span><select name="tecnico" defaultValue="" aria-invalid={Boolean(errores.tecnico)}><option value="" disabled>{tecnicosActivos.length ? 'Selecciona un técnico' : 'No hay técnicos activos'}</option>{tecnicosActivos.map((tecnico) => <option value={tecnico.codigo} key={tecnico.codigo}>{tecnico.nombre} · {tecnico.especialidad}</option>)}</select>{errores.tecnico && <small>{errores.tecnico}</small>}</label>
                  <label><span>Fecha del trabajo *</span><input name="fecha" type="date" defaultValue={fechaActiva || hoyLocal()} aria-invalid={Boolean(errores.fecha)} />{errores.fecha && <small>{errores.fecha}</small>}</label>
                </div>
              </fieldset>

              <fieldset className="earning-form-section">
                <legend><span>3</span><span><b>Montos</b><small>Ingresa lo cobrado y lo que se gastó.</small></span></legend>
                <div className="earning-form-grid">
                  <label><span>Cobrado al cliente (Bs) *</span><input name="cobrado" type="number" inputMode="decimal" min="0" step="0.01" value={cobradoBorrador} onChange={(evento) => setCobradoBorrador(evento.target.value)} aria-invalid={Boolean(errores.cobrado)} />{errores.cobrado && <small>{errores.cobrado}</small>}</label>
                  <label><span>Capital o gasto (Bs) *</span><input name="capital" type="number" inputMode="decimal" min="0" step="0.01" value={capitalBorrador} onChange={(evento) => setCapitalBorrador(evento.target.value)} aria-invalid={Boolean(errores.capital)} />{errores.capital && <small>{errores.capital}</small>}</label>
                </div>
                <div className={`earning-form-result ${gananciaBorrador < 0 ? 'negative' : ''}`} aria-live="polite"><span>Ganancia calculada</span><strong>Bs {moneda.format(gananciaBorrador)}</strong><small>Cobrado − Capital</small></div>
              </fieldset>
              <div className="client-form-actions"><button type="button" onClick={cerrarFormulario}>Cancelar</button><button type="submit">Guardar trabajo</button></div>
              <p className="client-form-note">Registro temporal: se conserva mientras esta página permanezca abierta.</p>
            </form>
          </section>
        </div>
      )}
    </main>
  )
}
