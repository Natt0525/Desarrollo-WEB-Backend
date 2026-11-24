import type { ModuloAdmin } from './tipos'

type Propiedades = {
  activo: ModuloAdmin
  alCambiar: (modulo: ModuloAdmin) => void
  alSalir: () => void
  iconosSvg?: boolean
}

const modulos: Array<{ id: ModuloAdmin; icono: string; texto: string }> = [
  { id: 'celulares', icono: '▣', texto: 'Celulares' },
  { id: 'pantallas', icono: '▤', texto: 'Pantallas' },
  { id: 'clientes', icono: '◎', texto: 'Clientes' },
  { id: 'tecnicos', icono: '◇', texto: 'Técnicos' },
  { id: 'ganancias', icono: '↗', texto: 'Ganancias' },
]

function IconoModulo({ modulo }: { modulo: ModuloAdmin }) {
  if (modulo === 'celulares') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <rect x="7" y="2" width="10" height="20" rx="2" />
        <path d="M10 18h4" />
      </svg>
    )
  }

  if (modulo === 'pantallas') return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="3" y="4" width="18" height="15" rx="2" />
      <path d="M8 22h8M12 19v3" />
    </svg>
  )

  if (modulo === 'clientes') return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 21a7.5 7.5 0 0115 0" />
    </svg>
  )

  if (modulo === 'tecnicos') return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M14.7 6.3a4 4 0 01-5 5L4 17l3 3 5.7-5.7a4 4 0 005-5l-2.4 2.4-3-3 2.4-2.4z" />
    </svg>
  )

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M4 19V9M10 19V5M16 19v-7M3 19h18M15 5h5v5M20 5l-7 7-3-3-6 6" />
    </svg>
  )
}

export function NavegacionAdmin({ activo, alCambiar, alSalir, iconosSvg = false }: Propiedades) {
  return (
    <aside className="sales-rail">
      <button className="sales-mark" type="button" onClick={alSalir} aria-label="Volver a la portada">
        <b>Z</b><span>ZION<br />TECH</span>
      </button>

      <nav aria-label="Módulos administrativos">
        {modulos.map((modulo) => (
          <button
            className={activo === modulo.id ? 'active' : ''}
            type="button"
            key={modulo.id}
            aria-current={activo === modulo.id ? 'page' : undefined}
            onClick={() => alCambiar(modulo.id)}
          >
            {iconosSvg ? <IconoModulo modulo={modulo.id} /> : <i aria-hidden="true">{modulo.icono}</i>}
            <span>{modulo.texto}</span>
          </button>
        ))}
      </nav>

      <div className="rail-user">
        <span>ZT</span>
        <div><b>Propietario</b><small>Administrador</small></div>
      </div>
    </aside>
  )
}
