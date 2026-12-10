import { useEffect, useState } from 'react'
import { NavegacionAdmin } from '../../compartido/NavegacionAdmin'
import type { ModuloAdmin } from '../../compartido/tipos'
import '../../compartido/estilos/registros.css'
import './bitacora.css'
import { listarBitacora } from './apiBitacora'
import type { ConsultaBitacora, EventoAcceso, RespuestaBitacora } from './modelo'

type Propiedades = { alCambiarModulo: (modulo: ModuloAdmin) => void; alSalir: () => void }

const consultaInicial: ConsultaBitacora = { pagina: 1, limite: 25, buscar: '', evento: '', desde: '', hasta: '' }
const etiquetasEvento: Record<EventoAcceso, string> = {
  inicio_exitoso: 'Ingreso correcto',
  inicio_fallido: 'Ingreso fallido',
  cierre_sesion: 'Cierre de sesión',
  bloqueo: 'Cuenta bloqueada',
  recuperacion_solicitada: 'Recuperación solicitada',
  recuperacion_completada: 'Recuperación completada',
}
const formatoFecha = new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium', timeStyle: 'medium' })

export default function BitacoraPanel({ alCambiarModulo, alSalir }: Propiedades) {
  const [borrador, setBorrador] = useState(consultaInicial)
  const [consulta, setConsulta] = useState(consultaInicial)
  const [respuesta, setRespuesta] = useState<RespuestaBitacora | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controlador = new AbortController()
    listarBitacora(consulta, controlador.signal)
      .then(setRespuesta)
      .catch((motivo) => {
        if (motivo instanceof DOMException && motivo.name === 'AbortError') return
        setError(motivo instanceof Error ? motivo.message : 'No se pudo cargar la bitácora.')
      })
      .finally(() => { if (!controlador.signal.aborted) setCargando(false) })
    return () => controlador.abort()
  }, [consulta])

  function aplicarFiltros(evento: React.FormEvent) {
    evento.preventDefault()
    setCargando(true)
    setError('')
    setConsulta({ ...borrador, pagina: 1, buscar: borrador.buscar.trim() })
  }

  function limpiarFiltros() {
    setCargando(true)
    setError('')
    setBorrador({ ...consultaInicial })
    setConsulta({ ...consultaInicial })
  }

  function cambiarPagina(pagina: number) {
    setCargando(true)
    setError('')
    setBorrador((actual) => ({ ...actual, pagina }))
    setConsulta((actual) => ({ ...actual, pagina }))
  }

  function reintentar() {
    setCargando(true)
    setError('')
    setConsulta((actual) => ({ ...actual }))
  }

  const paginacion = respuesta?.paginacion
  return (
    <main className="sales-shell clients-shell bitacora-shell">
      <NavegacionAdmin activo="bitacora" alCambiar={alCambiarModulo} alSalir={alSalir} iconosSvg />
      <section className="sales-workspace clients-workspace">
        <header className="sales-topbar clients-topbar">
          <div><h1>Bitácora de accesos</h1><span>Consulta de ingresos y eventos de seguridad</span></div>
          <button className="exit-dashboard" type="button" onClick={alSalir}>Salir</button>
        </header>

        <form className="bitacora-filtros" onSubmit={aplicarFiltros}>
          <label><span>Buscar</span><input value={borrador.buscar} onChange={(evento) => setBorrador({ ...borrador, buscar: evento.target.value })} placeholder="Usuario, IP o navegador" /></label>
          <label><span>Evento</span><select value={borrador.evento} onChange={(evento) => setBorrador({ ...borrador, evento: evento.target.value as EventoAcceso | '' })}><option value="">Todos</option>{Object.entries(etiquetasEvento).map(([valor, etiqueta]) => <option value={valor} key={valor}>{etiqueta}</option>)}</select></label>
          <label><span>Desde</span><input type="date" value={borrador.desde} onChange={(evento) => setBorrador({ ...borrador, desde: evento.target.value })} /></label>
          <label><span>Hasta</span><input type="date" min={borrador.desde || undefined} value={borrador.hasta} onChange={(evento) => setBorrador({ ...borrador, hasta: evento.target.value })} /></label>
          <div className="bitacora-filtro-acciones"><button type="submit">Aplicar filtros</button><button type="button" onClick={limpiarFiltros}>Limpiar</button></div>
        </form>

        <section className="clients-table-wrap bitacora-tabla-wrap" aria-labelledby="bitacora-titulo" aria-busy={cargando}>
          <div className="clients-table-heading"><div><h2 id="bitacora-titulo">Actividad registrada</h2><p>{paginacion?.total ?? 0} eventos encontrados</p></div><span>Los registros son de consulta y no pueden editarse.</span></div>
          {error && <div className="clients-empty" role="alert"><b>No se pudo cargar la bitácora.</b><span>{error}</span><button type="button" onClick={reintentar}>Reintentar</button></div>}
          {!error && cargando && !respuesta && <div className="clients-empty" role="status"><b>Cargando actividad...</b><span>Consultando los eventos de seguridad.</span></div>}
          {!error && respuesta && respuesta.registros.length > 0 && <>
            {cargando && <p className="bitacora-actualizando" role="status">Actualizando resultados...</p>}
            <table className="clients-table bitacora-tabla">
              <caption className="sr-only">Eventos de acceso registrados por el sistema</caption>
              <thead><tr><th scope="col">Fecha y hora</th><th scope="col">Usuario</th><th scope="col">Evento</th><th scope="col">Dirección IP</th><th scope="col">Navegador</th></tr></thead>
              <tbody>{respuesta.registros.map((registro) => <tr key={registro.id}>
                <td data-label="Fecha y hora"><time dateTime={registro.fechaEvento}>{formatoFecha.format(new Date(registro.fechaEvento))}</time></td>
                <td data-label="Usuario"><b>{registro.usuario?.nombreUsuario ?? registro.usuarioIntentado ?? 'No identificado'}</b>{registro.usuario && registro.usuarioIntentado && registro.usuario.nombreUsuario !== registro.usuarioIntentado && <small>Intento: {registro.usuarioIntentado}</small>}</td>
                <td data-label="Evento"><span className={`bitacora-evento bitacora-evento--${registro.evento}`}>{etiquetasEvento[registro.evento]}</span></td>
                <td data-label="Dirección IP"><code>{registro.direccionIp}</code></td>
                <td data-label="Navegador"><span className="bitacora-agente" title={registro.navegador ?? undefined}>{registro.navegador ?? 'No disponible'}</span></td>
              </tr>)}</tbody>
            </table>
            <nav className="bitacora-paginacion" aria-label="Paginación de la bitácora">
              <button type="button" disabled={cargando || paginacion!.pagina <= 1} onClick={() => cambiarPagina(paginacion!.pagina - 1)}>Anterior</button>
              <span>Página {paginacion!.pagina} de {paginacion!.totalPaginas} · {paginacion!.total} registros</span>
              <button type="button" disabled={cargando || paginacion!.pagina >= paginacion!.totalPaginas} onClick={() => cambiarPagina(paginacion!.pagina + 1)}>Siguiente</button>
            </nav>
          </>}
          {!error && !cargando && respuesta?.registros.length === 0 && <div className="clients-empty" role="status"><b>No hay eventos para mostrar.</b><span>Prueba con otros filtros o un intervalo de fechas diferente.</span><button type="button" onClick={limpiarFiltros}>Limpiar filtros</button></div>}
        </section>
      </section>
    </main>
  )
}
