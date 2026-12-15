import { useEffect, useMemo, useRef, useState } from 'react'
import { NavegacionAdmin } from '../../compartido/NavegacionAdmin'
import type { ModuloAdmin } from '../../compartido/tipos'
import '../../compartido/estilos/registros.css'
import { cargarReporteMensual, descargarReporteMensual } from './apiReportes'
import type { PuntoReporte, ResumenReporte } from './modelo'
import './reportes.css'

type Propiedades = { alCambiarModulo: (modulo: ModuloAdmin) => void; alSalir: () => void }
const moneda = new Intl.NumberFormat('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function mesActual() {
  const hoy = new Date()
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`
}

function nombreMes(mes: string) {
  return new Intl.DateTimeFormat('es-BO', { month: 'long', year: 'numeric' }).format(new Date(`${mes}-15T12:00:00`))
}

function diaCorto(fecha: string) {
  return new Intl.DateTimeFormat('es-BO', { day: '2-digit', month: 'short' }).format(new Date(`${fecha}T12:00:00`)).replace('.', '')
}

function GraficoResultados({ puntos }: { puntos: PuntoReporte[] }) {
  const ancho = Math.max(680, puntos.length * 56 + 76)
  const alto = 260
  const margen = { arriba: 20, derecha: 22, abajo: 42, izquierda: 54 }
  const areaAlto = alto - margen.arriba - margen.abajo
  const maximo = Math.max(1, ...puntos.flatMap((punto) => [punto.ingresos, Math.abs(punto.resultado)]))
  const tieneNegativos = puntos.some((punto) => punto.resultado < 0)
  const baseY = tieneNegativos ? margen.arriba + areaAlto * 0.72 : margen.arriba + areaAlto
  const escalaPositiva = (baseY - margen.arriba) / maximo
  const escalaNegativa = (margen.arriba + areaAlto - baseY) / maximo
  const espacio = (ancho - margen.izquierda - margen.derecha) / Math.max(1, puntos.length)
  const anchoBarra = Math.min(15, espacio * 0.28)
  const lineas = [0.25, 0.5, 0.75, 1]

  return (
    <div className="report-chart-scroll" tabIndex={0} aria-label="Gráfico desplazable de ingresos y resultado neto por día">
      <svg className="report-chart" width={ancho} height={alto} viewBox={`0 0 ${ancho} ${alto}`} role="img" aria-labelledby="chart-title chart-desc">
        <title id="chart-title">Ingresos y resultado neto diario</title>
        <desc id="chart-desc">Barras azules para ingresos y verdes o rojas para resultado neto. La tabla posterior contiene los mismos valores.</desc>
        {lineas.map((linea) => {
          const y = baseY - maximo * linea * escalaPositiva
          return <g key={linea}><line x1={margen.izquierda} x2={ancho - margen.derecha} y1={y} y2={y} /><text x={margen.izquierda - 8} y={y + 4} textAnchor="end">{moneda.format(maximo * linea)}</text></g>
        })}
        <line className="report-chart-baseline" x1={margen.izquierda} x2={ancho - margen.derecha} y1={baseY} y2={baseY} />
        {puntos.map((punto, indice) => {
          const centro = margen.izquierda + espacio * indice + espacio / 2
          const altoIngreso = punto.ingresos * escalaPositiva
          const escalaResultado = punto.resultado >= 0 ? escalaPositiva : escalaNegativa
          const altoResultado = Math.abs(punto.resultado) * escalaResultado
          return <g key={punto.fecha}>
            <rect className="report-bar-income" x={centro - anchoBarra - 2} y={baseY - altoIngreso} width={anchoBarra} height={altoIngreso}><title>{diaCorto(punto.fecha)} · Ingresos Bs {moneda.format(punto.ingresos)}</title></rect>
            <rect className={punto.resultado < 0 ? 'report-bar-negative' : 'report-bar-result'} x={centro + 2} y={punto.resultado >= 0 ? baseY - altoResultado : baseY} width={anchoBarra} height={altoResultado}><title>{diaCorto(punto.fecha)} · Resultado Bs {moneda.format(punto.resultado)}</title></rect>
            <text className="report-chart-date" x={centro} y={alto - 15} textAnchor="middle">{diaCorto(punto.fecha)}</text>
          </g>
        })}
      </svg>
    </div>
  )
}

export default function ReportesPanel({ alCambiarModulo, alSalir }: Propiedades) {
  const [mes, setMes] = useState(mesActual)
  const [reporte, setReporte] = useState<ResumenReporte | null>(null)
  const [cargando, setCargando] = useState(true)
  const [descargando, setDescargando] = useState(false)
  const [visorPdfAbierto, setVisorPdfAbierto] = useState(false)
  const [urlPdf, setUrlPdf] = useState('')
  const [error, setError] = useState('')
  const botonCerrarVisorRef = useRef<HTMLButtonElement>(null)

  useEffect(() => () => {
    if (urlPdf) URL.revokeObjectURL(urlPdf)
  }, [urlPdf])

  useEffect(() => {
    if (!visorPdfAbierto) return
    botonCerrarVisorRef.current?.focus()
    const cerrarConEscape = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') cerrarVisorPdf()
    }
    window.addEventListener('keydown', cerrarConEscape)
    return () => window.removeEventListener('keydown', cerrarConEscape)
  }, [visorPdfAbierto])

  useEffect(() => {
    let vigente = true
    cargarReporteMensual(mes)
      .then((datos) => { if (vigente) setReporte(datos) })
      .catch((motivo) => { if (vigente) setError(motivo instanceof Error ? motivo.message : 'No se pudo cargar el reporte.') })
      .finally(() => { if (vigente) setCargando(false) })
    return () => { vigente = false }
  }, [mes])

  const etiquetasResumen = useMemo(() => reporte ? [
    ['Ingresos', reporte.totales.ingresos, 'Cobros por reparaciones y ventas'],
    ['Costos', reporte.totales.costos, 'Repuestos y costo de inventario'],
    ['Comisiones', reporte.totales.comisiones, 'Participación de técnicos'],
    ['Resultado neto', reporte.totales.resultadoNeto, `${reporte.totales.operaciones} operaciones`],
  ] as const : [], [reporte])

  async function abrirVisorPdf() {
    setDescargando(true); setError('')
    try {
      const archivo = await descargarReporteMensual(mes)
      const url = URL.createObjectURL(archivo)
      setUrlPdf((anterior) => {
        if (anterior) URL.revokeObjectURL(anterior)
        return url
      })
      setVisorPdfAbierto(true)
    } catch (motivo) { setError(motivo instanceof Error ? motivo.message : 'No se pudo generar el PDF.') }
    finally { setDescargando(false) }
  }

  function cerrarVisorPdf() { setVisorPdfAbierto(false) }

  function descargarPdf() {
    if (!urlPdf) return
    const enlace = document.createElement('a')
    enlace.href = urlPdf; enlace.download = `zion-tech-reporte-${mes}.pdf`; enlace.click()
  }

  return (
    <main className="sales-shell clients-shell reports-shell">
      <NavegacionAdmin activo="reportes" alCambiar={alCambiarModulo} alSalir={alSalir} iconosSvg />
      <section className="sales-workspace clients-workspace">
        <header className="sales-topbar clients-topbar">
          <div><h1>Reportes</h1><span>Resultados mensuales de reparaciones y ventas</span></div>
          <div className="sales-top-actions"><button type="button" onClick={abrirVisorPdf} disabled={cargando || descargando || !reporte}>{descargando ? 'Generando PDF…' : 'Ver PDF'}</button><button className="exit-dashboard" type="button" onClick={alSalir}>Salir</button></div>
        </header>

        <div className="reports-toolbar">
          <label><span>Mes del reporte</span><input type="month" value={mes} onChange={(evento) => { setCargando(true); setError(''); setMes(evento.target.value) }} /></label>
          <p><b>{nombreMes(mes)}</b><span>Los importes se calculan desde los registros persistentes.</span></p>
        </div>

        {error && <div className="clients-empty reports-error" role="alert"><b>No se pudo completar la consulta.</b><span>{error}</span></div>}
        {cargando && <div className="clients-empty" role="status"><b>Calculando el reporte…</b><span>Consultando reparaciones y ventas del mes.</span></div>}

        {!cargando && reporte && <>
          <section className="report-summary" aria-label="Resumen mensual">
            {etiquetasResumen.map(([etiqueta, valor, detalle]) => <article className={etiqueta === 'Resultado neto' ? 'featured' : ''} key={etiqueta}><span>{etiqueta}</span><strong className={valor < 0 ? 'negative' : ''}>Bs {moneda.format(valor)}</strong><small>{detalle}</small></article>)}
          </section>

          <section className="report-chart-card" aria-labelledby="report-chart-heading">
            <header><div><span>Comportamiento diario</span><h2 id="report-chart-heading">Ingresos frente al resultado neto</h2></div><div className="report-legend" aria-label="Leyenda"><span><i className="income" />Ingresos</span><span><i className="result" />Resultado neto</span><span><i className="negative" />Resultado negativo</span></div></header>
            {reporte.serieDiaria.length ? <GraficoResultados puntos={reporte.serieDiaria} /> : <div className="reports-no-data"><b>Sin movimientos en este mes</b><span>El gráfico aparecerá cuando se registre una reparación terminada o una venta.</span></div>}
          </section>

          <section className="report-origins" aria-label="Resultados por actividad">
            <article><span>Reparaciones</span><strong>Bs {moneda.format(reporte.reparaciones.resultadoNeto)}</strong><small>{reporte.reparaciones.cantidad} trabajos · Bs {moneda.format(reporte.reparaciones.ingresos)} de ingresos</small></article>
            <article><span>Ventas de inventario</span><strong>Bs {moneda.format(reporte.inventario.resultadoNeto)}</strong><small>{reporte.inventario.cantidad} ventas · Bs {moneda.format(reporte.inventario.ingresos)} de ingresos</small></article>
          </section>

          {reporte.serieDiaria.length > 0 && <details className="report-table-details"><summary>Ver detalle diario en tabla</summary><div className="report-table-scroll"><table><caption className="sr-only">Detalle diario del reporte de {nombreMes(mes)}</caption><thead><tr><th scope="col">Fecha</th><th scope="col">Operaciones</th><th scope="col">Ingresos</th><th scope="col">Costos</th><th scope="col">Comisiones</th><th scope="col">Resultado neto</th></tr></thead><tbody>{reporte.serieDiaria.map((punto) => <tr key={punto.fecha}><th scope="row">{diaCorto(punto.fecha)}</th><td>{punto.operaciones}</td><td>Bs {moneda.format(punto.ingresos)}</td><td>Bs {moneda.format(punto.costos)}</td><td>Bs {moneda.format(punto.comisiones)}</td><td className={punto.resultado < 0 ? 'negative' : ''}>Bs {moneda.format(punto.resultado)}</td></tr>)}</tbody></table></div></details>}
        </>}
      </section>
      {visorPdfAbierto && urlPdf && <div className="report-pdf-layer" role="dialog" aria-modal="true" aria-labelledby="report-pdf-title">
        <button className="report-pdf-backdrop" type="button" onClick={cerrarVisorPdf} aria-label="Cerrar visor de PDF" />
        <section className="report-pdf-dialog">
          <header>
            <div><span>Reporte mensual</span><h2 id="report-pdf-title">{nombreMes(mes)}</h2></div>
            <button ref={botonCerrarVisorRef} type="button" onClick={cerrarVisorPdf} aria-label="Cerrar visor de PDF">×</button>
          </header>
          <iframe title={`Reporte mensual de ${nombreMes(mes)}`} src={urlPdf} />
          <footer>
            <button type="button" className="report-pdf-download" onClick={descargarPdf}>Descargar PDF</button>
            <a href={urlPdf} target="_blank" rel="noreferrer">Abrir en otra pestaña</a>
            <button type="button" onClick={cerrarVisorPdf}>Cerrar</button>
          </footer>
        </section>
      </div>}
    </main>
  )
}
