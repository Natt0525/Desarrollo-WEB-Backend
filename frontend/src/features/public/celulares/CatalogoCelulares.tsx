import { useEffect, useState } from 'react'
import sinFoto from '../../../assets/no-photo.svg'
import { listarCelularesPublicos, type CelularPublico } from './apiCatalogoCelulares'
import './catalogoCelulares.css'

const moneda = new Intl.NumberFormat('es-BO')

function IconoFlecha() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" /></svg>
}

function IconoVolver() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M11 6l-6 6 6 6" /></svg>
}

function TarjetaCelular({ celular }: { celular: CelularPublico }) {
  const imagenes = celular.fotos.length ? celular.fotos.map(({ url }) => url) : [sinFoto]
  const [imagen, setImagen] = useState(imagenes[0])
  const mensaje = encodeURIComponent(`Hola, quiero consultar por el ${celular.marca} ${celular.modelo} (${celular.codigo}) de Bs ${moneda.format(celular.precio)}.`)

  return (
    <article className="celular-publico">
      <div className="celular-publico-imagen">
        <img src={imagen} alt={`${celular.marca} ${celular.modelo} en color ${celular.color}`} />
        <span className={celular.estado === 'Reservado' ? 'reservado' : ''}><i /> {celular.estado}</span>
        {imagenes.length > 1 && <div className="catalogo-miniaturas" aria-label={`Fotografías de ${celular.modelo}`}>{imagenes.map((url, indice) => <button className={imagen === url ? 'activa' : ''} type="button" aria-label={`Ver fotografía ${indice + 1}`} aria-pressed={imagen === url} onClick={() => setImagen(url)} key={url}><img src={url} alt="" /></button>)}</div>}
      </div>
      <div className="celular-publico-info">
        <div className="celular-publico-encabezado"><span>{celular.codigo}</span><h2>{celular.marca} {celular.modelo}</h2><p>{celular.ram} RAM · {celular.almacenamiento} · {celular.color}</p></div>
        <strong className="celular-publico-precio"><span>Precio publicado</span>Bs {moneda.format(celular.precio)}</strong>
        <dl className="celular-publico-datos">
          <div><dt>Estado estético</dt><dd>{celular.estadoEstetico}</dd></div>
          <div><dt>Salud de batería</dt><dd>{celular.bateria === null ? 'Pendiente' : `${celular.bateria}%`}</dd></div>
          <div><dt>Garantía</dt><dd>{celular.garantia || 'Consultar'}</dd></div>
          <div><dt>Incluye</dt><dd>{celular.accesorios || 'Sin accesorios'}</dd></div>
        </dl>
        <div className="celular-publico-componentes"><span>LO QUE REVISAMOS</span><ul>{celular.revisiones.map(({ componente, resultado }) => <li key={componente}><i />{componente}: {resultado}</li>)}</ul></div>
        <a className="celular-publico-accion" href={`https://wa.me/59170681187?text=${mensaje}`} aria-label={`Consultar por WhatsApp sobre ${celular.modelo}`}>{celular.estado === 'Reservado' ? 'Consultar la reserva' : 'Consultar este equipo'} <IconoFlecha /></a>
      </div>
    </article>
  )
}

function CatalogoCelulares() {
  const [celulares, setCelulares] = useState<CelularPublico[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let vigente = true
    listarCelularesPublicos()
      .then((registros) => { if (vigente) setCelulares(registros) })
      .catch((motivo) => { if (vigente) setError(motivo instanceof Error ? motivo.message : 'No se pudo cargar el catálogo.') })
      .finally(() => { if (vigente) setCargando(false) })
    return () => { vigente = false }
  }, [])

  const disponibles = celulares.filter((celular) => celular.estado === 'Disponible').length
  const reservados = celulares.filter((celular) => celular.estado === 'Reservado').length

  return (
    <div className="catalogo-publico">
      <a className="skip-link" href="#catalogo-lista">Saltar al catálogo</a>
      <header className="catalogo-nav"><a className="catalogo-volver" href="#inicio" aria-label="Volver al menú principal"><IconoVolver /><span className="volver-completo">Volver al menú principal</span><span className="volver-corto">Menú principal</span></a><a className="wordmark" href="#inicio" aria-label="Zion Tech"><span>ZION</span><i /><span>TECH</span></a><span>CELULARES DE MEDIO USO</span></header>
      <main>
        <section className="catalogo-portada" aria-labelledby="catalogo-titulo"><div><p>DISPONIBLES HOY · LA PAZ</p><h1 id="catalogo-titulo">Celulares listos<br />para una nueva vida.</h1></div><div className="catalogo-intro"><strong>{disponibles} {disponibles === 1 ? 'disponible' : 'disponibles'} · {reservados} {reservados === 1 ? 'reservado' : 'reservados'}</strong></div></section>
        <section className="catalogo-lista" id="catalogo-lista" aria-label="Celulares disponibles">
          {cargando && <div className="catalogo-estado" role="status"><strong>Cargando equipos…</strong><p>Estamos consultando la disponibilidad actual.</p></div>}
          {error && <div className="catalogo-estado" role="alert"><strong>No se pudo cargar el catálogo.</strong><p>{error}</p><button type="button" onClick={() => window.location.reload()}>Reintentar</button></div>}
          {!cargando && !error && celulares.length === 0 && <div className="catalogo-estado"><strong>No hay equipos publicados por ahora.</strong><p>La disponibilidad cambia. Puedes consultarnos qué modelos están por ingresar.</p></div>}
          {!cargando && !error && celulares.map((celular) => <TarjetaCelular celular={celular} key={celular.codigo} />)}
        </section>
        <section className="catalogo-aviso" aria-label="Información sobre disponibilidad"><span>¿BUSCAS OTRO MODELO?</span><p>La disponibilidad cambia. Escríbenos y te contamos qué equipos están por ingresar.</p><a href="https://wa.me/59170681187?text=Hola%2C%20busco%20un%20celular%20de%20medio%20uso.">Preguntar por otro modelo <IconoFlecha /></a></section>
      </main>
      <div className="catalogo-pie"><div className="wordmark"><span>ZION</span><i /><span>TECH</span></div><p>Equipos revisados · Precios claros</p></div>
    </div>
  )
}

export default CatalogoCelulares
