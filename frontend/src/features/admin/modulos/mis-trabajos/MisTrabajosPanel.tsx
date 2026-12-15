import { useEffect, useState } from 'react'
import { solicitarApi } from '../../compartido/api'
import { NavegacionAdmin } from '../../compartido/NavegacionAdmin'
import type { ModuloAdmin } from '../../compartido/tipos'
import '../../compartido/estilos/registros.css'
import './mis-trabajos.css'

type Trabajo = { id: string; descripcion: string; estado: string; diagnostico: string | null; ordenCodigo: string; clienteNombre: string; equipo: string; fallaReportada: string; accesorios: string | null; ubicacion: string | null; siguientePaso: string | null; fechaRecepcion: string; fechaPrometida: string | null }
type Propiedades = { alCambiarModulo: (modulo: ModuloAdmin) => void; alSalir: () => void }

export default function MisTrabajosPanel({ alCambiarModulo, alSalir }: Propiedades) {
  const [trabajos, setTrabajos] = useState<Trabajo[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => { solicitarApi<Trabajo[]>('/mis-trabajos').then(setTrabajos).catch((motivo) => setError(motivo instanceof Error ? motivo.message : 'No se pudieron cargar tus trabajos.')).finally(() => setCargando(false)) }, [])
  return <main className="sales-shell clients-shell mis-trabajos-shell">
    <NavegacionAdmin activo="mis-trabajos" alCambiar={alCambiarModulo} alSalir={alSalir} iconosSvg />
    <section className="sales-workspace clients-workspace">
      <header className="sales-topbar clients-topbar"><div><h1>Mis trabajos</h1><span>Consulta las reparaciones que tienes asignadas.</span></div><button className="exit-dashboard" type="button" onClick={alSalir}>Salir</button></header>
      {cargando ? <div className="clients-empty" role="status">Cargando tus trabajos…</div> : error ? <div className="clients-empty" role="alert"><b>No se pudieron cargar tus trabajos.</b><span>{error}</span></div> : trabajos.length ? <section className="mis-trabajos-lista" aria-label="Trabajos asignados">{trabajos.map((trabajo) => <article key={trabajo.id} className="mis-trabajo"><header><span>{trabajo.ordenCodigo}</span><strong>{trabajo.estado.replace('_', ' ')}</strong></header><h2>{trabajo.descripcion}</h2><p><b>{trabajo.equipo}</b> · {trabajo.clienteNombre}</p><dl><div><dt>Falla reportada</dt><dd>{trabajo.fallaReportada}</dd></div>{trabajo.diagnostico && <div><dt>Diagnóstico</dt><dd>{trabajo.diagnostico}</dd></div>}{trabajo.accesorios && <div><dt>Accesorios</dt><dd>{trabajo.accesorios}</dd></div>}{trabajo.ubicacion && <div><dt>Ubicación</dt><dd>{trabajo.ubicacion}</dd></div>}{trabajo.siguientePaso && <div><dt>Siguiente paso</dt><dd>{trabajo.siguientePaso}</dd></div>}</dl></article>)}</section> : <div className="clients-empty"><b>Aún no tienes trabajos asignados.</b><span>La propietaria podrá asignarte una reparación cuando corresponda.</span></div>}
    </section>
  </main>
}
