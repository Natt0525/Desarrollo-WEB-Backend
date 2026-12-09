import { useEffect, useMemo, useState } from 'react'
import { NavegacionAdmin } from '../../compartido/NavegacionAdmin'
import type { ModuloAdmin } from '../../compartido/tipos'
import { listarClientes } from '../clientes/apiClientes'
import type { Cliente } from '../clientes/modelo'
import { listarTecnicos } from '../tecnicos/apiTecnicos'
import type { Tecnico } from '../tecnicos/modelo'
import { actualizarOrden, actualizarTrabajo, agregarFotos, crearOrden, crearPresupuesto, crearTrabajo, listarOrdenes, obtenerOrden, registrarPago, responderPresupuesto } from './apiOrdenes'
import { etiquetasEstado, type EstadoOrden, type EstadoTrabajo, type Orden } from './modelo'
import './ordenes.css'

type Propiedades = { alCambiarModulo: (modulo: ModuloAdmin) => void; alSalir: () => void }
const hoy = () => new Date().toISOString().slice(0, 10)
const dinero = (valor: number) => new Intl.NumberFormat('es-BO', { style: 'currency', currency: 'BOB' }).format(valor)
const mensajeError = (motivo: unknown) => motivo instanceof Error ? motivo.message : 'No se pudo completar la operación.'
const estados = Object.keys(etiquetasEstado) as EstadoOrden[]

export default function OrdenesPanel({ alCambiarModulo, alSalir }: Propiedades) {
  const [ordenes, setOrdenes] = useState<Orden[]>([])
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([])
  const [seleccion, setSeleccion] = useState<Orden | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState<EstadoOrden | 'todas'>('todas')
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [recepcionAbierta, setRecepcionAbierta] = useState(false)

  useEffect(() => {
    Promise.all([listarOrdenes(), listarClientes(), listarTecnicos()])
      .then(([ordenesApi, clientesApi, tecnicosApi]) => { setOrdenes(ordenesApi); setClientes(clientesApi.filter((item) => item.activo)); setTecnicos(tecnicosApi.filter((item) => item.activo)) })
      .catch((motivo) => setError(mensajeError(motivo))).finally(() => setCargando(false))
  }, [])

  useEffect(() => {
    if (!recepcionAbierta && !seleccion) return
    const cerrar = (evento: KeyboardEvent) => { if (evento.key === 'Escape') { setRecepcionAbierta(false); setSeleccion(null) } }
    window.addEventListener('keydown', cerrar); return () => window.removeEventListener('keydown', cerrar)
  }, [recepcionAbierta, seleccion])

  const visibles = useMemo(() => {
    const termino = busqueda.trim().toLocaleLowerCase('es-BO')
    return ordenes.filter((orden) => (filtro === 'todas' || orden.estado === filtro) && (!termino || `${orden.codigo} ${orden.clienteNombre} ${orden.clienteTelefono} ${orden.marca} ${orden.modelo} ${orden.fallaReportada}`.toLocaleLowerCase('es-BO').includes(termino)))
  }, [busqueda, filtro, ordenes])

  function aplicar(actualizada: Orden, texto: string) {
    setSeleccion(actualizada)
    setOrdenes((actuales) => actuales.map((orden) => orden.codigo === actualizada.codigo ? actualizada : orden))
    setAviso(texto); setError('')
  }

  async function abrirOrden(codigo: string) {
    setError('')
    try { setSeleccion(await obtenerOrden(codigo)) } catch (motivo) { setError(mensajeError(motivo)) }
  }

  async function ejecutar(operacion: () => Promise<Orden>, texto: string) {
    setGuardando(true); setError('')
    try { aplicar(await operacion(), texto) } catch (motivo) { setError(mensajeError(motivo)) } finally { setGuardando(false) }
  }

  async function guardarRecepcion(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault(); const form = evento.currentTarget; const datos = new FormData(form)
    const cliente = clientes.find((item) => item.id === datos.get('clienteCodigo'))
    if (!cliente) { setError('Selecciona un cliente activo.'); return }
    setGuardando(true); setError('')
    try {
      let nueva = await crearOrden({ clienteCodigo: cliente.id, marca: String(datos.get('marca')), modelo: String(datos.get('modelo')), imei: String(datos.get('imei')), fallaReportada: String(datos.get('fallaReportada')), accesorios: String(datos.get('accesorios')), verificacionPendiente: datos.get('verificacionPendiente') === 'on', ubicacion: String(datos.get('ubicacion')), siguientePaso: 'Realizar diagnóstico', fechaRecepcion: String(datos.get('fechaRecepcion')), fechaPrometida: String(datos.get('fechaPrometida')) })
      const fotos = datos.getAll('fotos').filter((item): item is File => item instanceof File && item.size > 0)
      if (fotos.length) nueva = await agregarFotos(nueva.codigo, 'recepcion', fotos)
      setOrdenes((actuales) => [nueva, ...actuales]); setSeleccion(nueva); setRecepcionAbierta(false); setAviso(`${nueva.codigo} fue registrada.`)
    } catch (motivo) { setError(mensajeError(motivo)) } finally { setGuardando(false) }
  }

  if (cargando) return <main className="sales-shell orders-shell"><NavegacionAdmin activo="ordenes" alCambiar={alCambiarModulo} alSalir={alSalir} iconosSvg /><section className="sales-workspace"><div className="orders-empty" role="status">Cargando órdenes de reparación…</div></section></main>

  return <main className="sales-shell orders-shell">
    <NavegacionAdmin activo="ordenes" alCambiar={alCambiarModulo} alSalir={alSalir} iconosSvg />
    <section className="sales-workspace">
      <header className="sales-topbar"><div><h1>Órdenes de reparación</h1><span>Recepción, presupuesto y seguimiento hasta la entrega</span></div><div className="sales-top-actions"><button type="button" onClick={() => setRecepcionAbierta(true)}>+ Nueva orden</button><button className="exit-dashboard" type="button" onClick={alSalir}>Salir</button></div></header>
      <div className="inventory-toolbar orders-toolbar"><label className="inventory-search"><span>Buscar</span><input value={busqueda} onChange={(evento) => setBusqueda(evento.target.value)} placeholder="Código, cliente, teléfono o equipo" /></label><label>Estado<select value={filtro} onChange={(evento) => setFiltro(evento.target.value as EstadoOrden | 'todas')}><option value="todas">Todos</option>{estados.map((estado) => <option value={estado} key={estado}>{etiquetasEstado[estado]}</option>)}</select></label></div>
      {aviso && <div className="dashboard-notice" role="status"><span>{aviso}</span><button type="button" onClick={() => setAviso('')}>Cerrar</button></div>}
      {error && !recepcionAbierta && !seleccion && <div className="orders-alert" role="alert">{error}</div>}
      <section className="orders-list" aria-label="Órdenes registradas">
        {visibles.length ? visibles.map((orden) => <button type="button" className="order-card" key={orden.codigo} onClick={() => abrirOrden(orden.codigo)}><span className={`order-state state-${orden.estado}`}>{etiquetasEstado[orden.estado]}</span><b>{orden.codigo} · {orden.marca} {orden.modelo}</b><strong>{orden.clienteNombre}</strong><small>{orden.fallaReportada}</small><footer><span>{new Date(orden.fechaRecepcion).toLocaleDateString('es-BO')}</span><span>{orden.trabajos.length} trabajo(s) · {dinero(orden.pagado)} pagado</span></footer></button>) : <div className="orders-empty"><b>No hay órdenes para mostrar.</b><span>Cambia el filtro o registra una nueva recepción.</span></div>}
      </section>
    </section>

    {recepcionAbierta && <Capa titulo="Registrar recepción" cerrar={() => setRecepcionAbierta(false)} error={error}>
      <form className="orders-form" onSubmit={guardarRecepcion}>
        <label><span>Cliente *</span><select name="clienteCodigo" required defaultValue=""><option value="" disabled>Selecciona un cliente</option>{clientes.map((cliente) => <option value={cliente.id} key={cliente.id}>{cliente.nombre} · {cliente.telefono}</option>)}</select></label>
        <div className="orders-fields"><label><span>Marca *</span><input name="marca" minLength={2} maxLength={100} required /></label><label><span>Modelo *</span><input name="modelo" minLength={2} maxLength={160} required /></label></div>
        <label><span>Falla reportada *</span><textarea name="fallaReportada" minLength={3} required /></label><label><span>Accesorios entregados</span><textarea name="accesorios" /></label>
        <div className="orders-fields"><label><span>IMEI</span><input name="imei" inputMode="numeric" pattern="\d{14,16}" /></label><label><span>Ubicación</span><input name="ubicacion" placeholder="Estante o bandeja" /></label></div>
        <div className="orders-fields"><label><span>Fecha de recepción *</span><input name="fechaRecepcion" type="date" defaultValue={hoy()} required /></label><label><span>Fecha prometida</span><input name="fechaPrometida" type="date" /></label></div>
        <label><span>Fotos de recepción (máximo 5)</span><input name="fotos" type="file" accept="image/jpeg,image/png,image/webp" multiple /></label>
        <label className="orders-check"><input name="verificacionPendiente" type="checkbox" /><span>El equipo no enciende; IMEI u otros datos quedan pendientes de verificación.</span></label>
        <button className="orders-primary" type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Crear orden'}</button>
      </form>
    </Capa>}

    {seleccion && <Detalle orden={seleccion} tecnicos={tecnicos} guardando={guardando} error={error} cerrar={() => setSeleccion(null)} ejecutar={ejecutar} />}
  </main>
}

function Capa({ titulo, cerrar, error, children }: { titulo: string; cerrar: () => void; error?: string; children: React.ReactNode }) {
  return <div className="orders-layer" role="dialog" aria-modal="true" aria-label={titulo}><button className="orders-backdrop" type="button" onClick={cerrar} aria-label="Cerrar" /><section className="orders-drawer"><header><div><span>Órdenes de reparación</span><h2>{titulo}</h2></div><button type="button" onClick={cerrar} aria-label="Cerrar">×</button></header>{error && <div className="orders-alert drawer-alert" role="alert">{error}</div>}{children}</section></div>
}

function Detalle({ orden, tecnicos, guardando, error, cerrar, ejecutar }: { orden: Orden; tecnicos: Tecnico[]; guardando: boolean; error: string; cerrar: () => void; ejecutar: (operacion: () => Promise<Orden>, texto: string) => Promise<void> }) {
  const [seccion, setSeccion] = useState<'seguimiento' | 'trabajos' | 'presupuesto' | 'pagos' | 'fotos'>('seguimiento')
  return <Capa titulo={`${orden.codigo} · ${orden.marca} ${orden.modelo}`} cerrar={cerrar} error={error}>
    <div className="order-summary"><span className={`order-state state-${orden.estado}`}>{etiquetasEstado[orden.estado]}</span><b>{orden.clienteNombre}</b><a href={`tel:${orden.clienteTelefono}`}>{orden.clienteTelefono}</a><p>{orden.fallaReportada}</p><dl><div><dt>Pagado</dt><dd>{dinero(orden.pagado)}</dd></div><div><dt>Saldo</dt><dd>{dinero(orden.saldo ?? 0)}</dd></div></dl></div>
    <nav className="order-tabs" aria-label="Secciones de la orden">{(['seguimiento', 'trabajos', 'presupuesto', 'pagos', 'fotos'] as const).map((item) => <button type="button" aria-pressed={seccion === item} className={seccion === item ? 'active' : ''} onClick={() => setSeccion(item)} key={item}>{item[0].toUpperCase() + item.slice(1)}</button>)}</nav>
    {seccion === 'seguimiento' && <form className="orders-form" onSubmit={(evento) => { evento.preventDefault(); const datos = new FormData(evento.currentTarget); ejecutar(() => actualizarOrden(orden.codigo, { estado: String(datos.get('estado')) as EstadoOrden, diagnostico: String(datos.get('diagnostico')), ubicacion: String(datos.get('ubicacion')), siguientePaso: String(datos.get('siguientePaso')), fechaPrometida: String(datos.get('fechaPrometida')) }), 'Seguimiento actualizado.') }}><label><span>Estado</span><select name="estado" defaultValue={orden.estado}>{estados.map((estado) => <option value={estado} key={estado}>{etiquetasEstado[estado]}</option>)}</select></label><label><span>Diagnóstico general</span><textarea name="diagnostico" defaultValue={orden.diagnostico ?? ''} /></label><div className="orders-fields"><label><span>Ubicación</span><input name="ubicacion" defaultValue={orden.ubicacion ?? ''} /></label><label><span>Fecha prometida</span><input name="fechaPrometida" type="date" defaultValue={orden.fechaPrometida?.slice(0, 10) ?? ''} /></label></div><label><span>Siguiente paso</span><input name="siguientePaso" defaultValue={orden.siguientePaso ?? ''} /></label><button className="orders-primary" disabled={guardando}>Guardar seguimiento</button></form>}
    {seccion === 'trabajos' && <section className="order-section"><h3>Trabajos de la orden</h3>{orden.trabajos.map((trabajo) => <article className="work-item" key={trabajo.id}><div><b>{trabajo.descripcion}</b><span>{trabajo.tecnicoNombre ?? 'Sin técnico'} · {trabajo.estado.replace('_', ' ')}</span></div><select aria-label={`Estado de ${trabajo.descripcion}`} value={trabajo.estado} disabled={guardando} onChange={(evento) => ejecutar(() => actualizarTrabajo(orden.codigo, trabajo.id, { estado: evento.target.value as EstadoTrabajo }), 'Estado del trabajo actualizado.')}><option value="pendiente">Pendiente</option><option value="asignado">Asignado</option><option value="en_progreso">En progreso</option><option value="completado">Completado</option><option value="cancelado">Cancelado</option></select></article>)}<form className="orders-form compact" onSubmit={(evento) => { evento.preventDefault(); const datos = new FormData(evento.currentTarget); ejecutar(() => crearTrabajo(orden.codigo, { descripcion: String(datos.get('descripcion')), tecnicoCodigo: String(datos.get('tecnicoCodigo')), diagnostico: String(datos.get('diagnostico')) }), 'Trabajo añadido a la orden.'); evento.currentTarget.reset() }}><h3>Añadir trabajo</h3><label><span>Descripción *</span><input name="descripcion" minLength={3} required /></label><label><span>Técnico</span><select name="tecnicoCodigo" defaultValue=""><option value="">Sin asignar</option>{tecnicos.map((tecnico) => <option value={tecnico.codigo} key={tecnico.codigo}>{tecnico.nombre} · {tecnico.especialidad}</option>)}</select></label><label><span>Diagnóstico específico</span><textarea name="diagnostico" /></label><button className="orders-primary" disabled={guardando}>Añadir trabajo</button></form></section>}
    {seccion === 'presupuesto' && <section className="order-section"><h3>Historial de presupuestos</h3>{orden.presupuestos?.map((presupuesto) => <article className="budget-item" key={presupuesto.id}><header><b>Versión {presupuesto.version}</b><strong>{dinero(presupuesto.montoTotal)}</strong></header><span>Respuesta: {presupuesto.respuesta.replace('_', ' ')}</span>{presupuesto.respuesta === 'pendiente' && <div><button type="button" onClick={() => ejecutar(() => responderPresupuesto(orden.codigo, presupuesto.id, { respuesta: 'aprobado', comentario: '' }), 'Presupuesto aprobado.')}>Aprobar</button><button type="button" onClick={() => ejecutar(() => responderPresupuesto(orden.codigo, presupuesto.id, { respuesta: 'cambio_solicitado', comentario: 'Cliente solicita cambios' }), 'Cambio solicitado; crea una nueva versión.')}>Solicitar cambio</button><button type="button" onClick={() => ejecutar(() => responderPresupuesto(orden.codigo, presupuesto.id, { respuesta: 'rechazado', comentario: '' }), 'Presupuesto rechazado.')}>Rechazar</button></div>}</article>)}<form className="orders-form compact" onSubmit={(evento) => { evento.preventDefault(); const datos = new FormData(evento.currentTarget); const items = orden.trabajos.filter((trabajo) => datos.get(`usar-${trabajo.id}`) === 'on').map((trabajo) => ({ trabajoId: trabajo.id, descripcion: trabajo.descripcion, cantidad: 1, precioUnitario: Number(datos.get(`precio-${trabajo.id}`)) })); if (items.length) ejecutar(() => crearPresupuesto(orden.codigo, { notas: String(datos.get('notas')), items }), 'Nueva versión de presupuesto creada.') }}><h3>Nueva versión</h3>{orden.trabajos.map((trabajo) => <div className="budget-line" key={trabajo.id}><label className="orders-check"><input type="checkbox" name={`usar-${trabajo.id}`} defaultChecked /><span>{trabajo.descripcion}</span></label><input name={`precio-${trabajo.id}`} type="number" min="0" step="0.01" defaultValue={trabajo.precio ?? 0} aria-label={`Precio de ${trabajo.descripcion}`} /></div>)}<label><span>Notas</span><textarea name="notas" /></label><button className="orders-primary" disabled={guardando || !orden.trabajos.length}>Guardar nueva versión</button></form></section>}
    {seccion === 'pagos' && <section className="order-section">{orden.pagos?.map((pago) => <article className="payment-item" key={pago.id}><b>{pago.tipo}</b><span>{pago.metodo} · {new Date(pago.fecha).toLocaleDateString('es-BO')}</span><strong>{dinero(pago.monto)}</strong></article>)}<form className="orders-form compact" onSubmit={(evento) => { evento.preventDefault(); const datos = new FormData(evento.currentTarget); ejecutar(() => registrarPago(orden.codigo, { tipo: String(datos.get('tipo')), monto: Number(datos.get('monto')), metodo: String(datos.get('metodo')), referencia: String(datos.get('referencia')), fecha: String(datos.get('fecha')) }), 'Pago registrado.') }}><h3>Registrar movimiento</h3><div className="orders-fields"><label><span>Tipo</span><select name="tipo"><option value="anticipo">Anticipo</option><option value="pago">Pago</option><option value="reembolso">Reembolso</option></select></label><label><span>Monto *</span><input name="monto" type="number" min="0.01" step="0.01" required /></label></div><div className="orders-fields"><label><span>Método</span><select name="metodo"><option value="efectivo">Efectivo</option><option value="qr">QR</option><option value="transferencia">Transferencia</option><option value="tarjeta">Tarjeta</option><option value="otro">Otro</option></select></label><label><span>Fecha</span><input name="fecha" type="date" defaultValue={hoy()} required /></label></div><label><span>Referencia</span><input name="referencia" /></label><button className="orders-primary" disabled={guardando}>Registrar pago</button></form></section>}
    {seccion === 'fotos' && <section className="order-section"><h3>Fotografías privadas</h3>{orden.fotos?.map((foto) => <article className="photo-item" key={foto.id}><b>{foto.nombreOriginal}</b><span>{foto.tipo} · {new Date(foto.fecha).toLocaleString('es-BO')}</span></article>)}<form className="orders-form compact" onSubmit={(evento) => { evento.preventDefault(); const datos = new FormData(evento.currentTarget); const fotos = datos.getAll('fotos').filter((item): item is File => item instanceof File && item.size > 0); ejecutar(() => agregarFotos(orden.codigo, String(datos.get('tipo')), fotos), 'Fotografías adjuntadas.') }}><label><span>Etapa</span><select name="tipo"><option value="recepcion">Recepción</option><option value="diagnostico">Diagnóstico</option><option value="interna">Interna</option><option value="entrega">Entrega</option></select></label><label><span>Archivos (máximo 5)</span><input name="fotos" type="file" accept="image/jpeg,image/png,image/webp" multiple required /></label><button className="orders-primary" disabled={guardando}>Adjuntar fotografías</button></form></section>}
  </Capa>
}
