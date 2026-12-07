import { useMemo, useState } from 'react'
import { estadoPantalla, pantallasPublicas, type TecnologiaPantallaPublica } from './datosPantallasPublicas'
import './catalogoPantallas.css'

const moneda = new Intl.NumberFormat('es-BO')
const tecnologias: Array<'Todas' | TecnologiaPantallaPublica> = ['Todas', 'AMOLED', 'Incell', 'LCD']

function IconoFlecha() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" /></svg>
}

function IconoVolver() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M11 6l-6 6 6 6" /></svg>
}

export default function CatalogoPantallas() {
  const [busqueda, setBusqueda] = useState('')
  const [tecnologia, setTecnologia] = useState<'Todas' | TecnologiaPantallaPublica>('Todas')

  const pantallas = useMemo(() => [...pantallasPublicas]
    .sort((primera, segunda) => Number(primera.stock === 0) - Number(segunda.stock === 0))
    .filter((pantalla) => {
      const texto = `${pantalla.marca} ${pantalla.modelo} ${pantalla.compatibilidad}`.toLocaleLowerCase('es')
      const coincideBusqueda = texto.includes(busqueda.trim().toLocaleLowerCase('es'))
      const coincideTecnologia = tecnologia === 'Todas' || pantalla.tecnologia === tecnologia
      return coincideBusqueda && coincideTecnologia
    }), [busqueda, tecnologia])

  const disponibles = pantallasPublicas.filter((pantalla) => pantalla.stock > 0).length
  const agotadas = pantallasPublicas.length - disponibles

  return (
    <div className="pantallas-publicas">
      <a className="skip-link" href="#lista-pantallas">Saltar a las pantallas</a>

      <header className="pantallas-nav">
        <a className="pantallas-volver" href="#inicio" aria-label="Volver al menú principal">
          <IconoVolver />
          <span className="volver-completo">Volver al menú principal</span>
          <span className="volver-corto">Menú principal</span>
        </a>
        <a className="wordmark" href="#inicio" aria-label="Zion Tech"><span>ZION</span><i /><span>TECH</span></a>
        <span>VENTA DE PANTALLAS</span>
      </header>

      <main>
        <section className="pantallas-portada" aria-labelledby="pantallas-titulo">
          <div>
            <p>PANTALLAS PARA REPARACIÓN · LA PAZ</p>
            <h1 id="pantallas-titulo">La pantalla correcta<br />para tu modelo.</h1>
          </div>
          <strong>{disponibles} disponibles · {agotadas} agotada</strong>
        </section>

        <section className="pantallas-herramientas" aria-label="Buscar y filtrar pantallas">
          <label>
            <span>Busca tu celular</span>
            <input
              type="search"
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
              placeholder="Ej. iPhone 12, Galaxy A54 o A2172"
            />
          </label>
          <div className="pantallas-filtros" role="group" aria-label="Filtrar por tecnología">
            {tecnologias.map((opcion) => (
              <button
                className={tecnologia === opcion ? 'activo' : ''}
                type="button"
                aria-pressed={tecnologia === opcion}
                onClick={() => setTecnologia(opcion)}
                key={opcion}
              >
                {opcion}
              </button>
            ))}
          </div>
          <p aria-live="polite">{pantallas.length} {pantallas.length === 1 ? 'resultado' : 'resultados'}</p>
        </section>

        <section className="pantallas-lista" id="lista-pantallas" aria-label="Catálogo de pantallas">
          {pantallas.length ? pantallas.map((pantalla) => {
            const estado = estadoPantalla(pantalla.stock)
            const mensaje = encodeURIComponent(`Hola, quiero consultar por la pantalla ${pantalla.marca} ${pantalla.modelo} (${pantalla.id}) de Bs ${moneda.format(pantalla.precio)}.`)

            return (
              <article className="pantalla-publica" key={pantalla.id}>
                <div className="pantalla-publica-imagen">
                  <img src={pantalla.imagen} alt={`Pantalla ${pantalla.tecnologia} para ${pantalla.modelo}`} loading="lazy" />
                  <span className={pantalla.stock === 0 ? 'agotada' : pantalla.stock <= 2 ? 'bajo' : ''}><i />{estado}</span>
                  <b>{pantalla.tecnologia}</b>
                </div>

                <div className="pantalla-publica-info">
                  <header>
                    <span>{pantalla.id} · {pantalla.marca}</span>
                    <h2>{pantalla.modelo}</h2>
                    <p>{pantalla.compatibilidad}</p>
                  </header>

                  <strong className="pantalla-publica-precio"><span>Precio publicado</span>Bs {moneda.format(pantalla.precio)}</strong>

                  <dl>
                    <div><dt>Tecnología</dt><dd>{pantalla.tecnologia}</dd></div>
                    <div><dt>Presentación</dt><dd>{pantalla.presentacion}</dd></div>
                    <div><dt>Tipo de panel</dt><dd>{pantalla.panel}</dd></div>
                    <div><dt>Disponibilidad</dt><dd>{pantalla.stock > 0 ? `${pantalla.stock} unidades` : 'Sin unidades'}</dd></div>
                  </dl>

                  <p className="pantalla-publica-calidad"><span>Calidad</span>{pantalla.calidad}</p>

                  <a className="pantalla-publica-accion" href={`https://wa.me/59170681187?text=${mensaje}`} aria-label={`Consultar por WhatsApp la pantalla para ${pantalla.modelo}`}>
                    {pantalla.stock === 0 ? 'Consultar reposición' : 'Consultar esta pantalla'} <IconoFlecha />
                  </a>
                </div>
              </article>
            )
          }) : (
            <div className="pantallas-vacio">
              <strong>No encontramos esa pantalla.</strong>
              <p>Prueba con la marca, el modelo o el código que aparece en tu celular.</p>
              <button type="button" onClick={() => { setBusqueda(''); setTecnologia('Todas') }}>Ver todas</button>
            </div>
          )}
        </section>

        <section className="pantallas-aviso" aria-label="Consulta de compatibilidad">
          <span>¿NO ESTÁ TU MODELO?</span>
          <p>Envíanos el modelo exacto y revisamos qué pantalla corresponde.</p>
          <a href="https://wa.me/59170681187?text=Hola%2C%20quiero%20consultar%20una%20pantalla%20para%20mi%20celular.">Consultar compatibilidad <IconoFlecha /></a>
        </section>
      </main>

      <div className="pantallas-pie"><div className="wordmark"><span>ZION</span><i /><span>TECH</span></div><p>Compatibilidad confirmada · Precios claros</p></div>
    </div>
  )
}
