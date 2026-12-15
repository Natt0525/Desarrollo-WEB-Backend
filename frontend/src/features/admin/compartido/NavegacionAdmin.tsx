import { useEffect, useRef } from 'react'
import type { ModuloAdmin } from './tipos'
import { obtenerUsuarioSesion } from './api'
import { modulosAdmin } from './permisosModulos'

type Propiedades = {
  activo: ModuloAdmin
  alCambiar: (modulo: ModuloAdmin) => void
  alSalir: () => void
  iconosSvg?: boolean
}

function centrarOpcion(barra: HTMLElement, boton: HTMLElement) {
  if (!window.matchMedia('(max-width: 860px)').matches) return
  const margen = boton.getBoundingClientRect().left - barra.getBoundingClientRect().left
  barra.scrollLeft += margen - (barra.clientWidth - boton.clientWidth) / 2
}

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

  if (modulo === 'mis-trabajos') return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M5 4h14v16H5zM8 9h8M8 13h8M8 17h5" />
      <path d="M8 4V2h8v2" />
    </svg>
  )

  if (modulo === 'ordenes') return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M7 3h10v4H7zM5 5H3v16h18V5h-2M7 12h10M7 16h7" />
    </svg>
  )

  if (modulo === 'ganancias') return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M4 19V9M10 19V5M16 19v-7M3 19h18M15 5h5v5M20 5l-7 7-3-3-6 6" />
    </svg>
  )

  if (modulo === 'reportes') return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M4 3h16v18H4zM8 15v2M12 11v6M16 7v10" />
    </svg>
  )

  if (modulo === 'bitacora') return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M5 3h14v18H5zM8 7h8M8 11h5" />
      <circle cx="16" cy="16" r="3" />
      <path d="M16 14.5V16l1 1" />
    </svg>
  )

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 19a5.5 5.5 0 0111 0M16 8h5M18.5 5.5v5" />
    </svg>
  )
}

export function NavegacionAdmin({ activo, alCambiar, alSalir, iconosSvg = false }: Propiedades) {
  const usuario = obtenerUsuarioSesion()
  const navegacionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const barra = navegacionRef.current
    if (!barra) return
    const mostrarActivo = () => {
      const boton = barra.querySelector<HTMLElement>('[aria-current="page"]')
      if (boton) centrarOpcion(barra, boton)
    }
    mostrarActivo()
    const observador = new ResizeObserver(mostrarActivo)
    observador.observe(barra)
    return () => observador.disconnect()
  }, [activo])
  return (
    <aside className="sales-rail">
      <button className="sales-mark" type="button" onClick={alSalir} aria-label="Volver a la portada">
        <b>Z</b><span>ZION<br />TECH</span>
      </button>

      <nav ref={navegacionRef} aria-label="Módulos administrativos">
        {modulosAdmin.filter((modulo) => usuario?.permisos.includes(modulo.permiso)).map((modulo) => (
          <button
            className={activo === modulo.id ? 'active' : ''}
            type="button"
            key={modulo.id}
            aria-current={activo === modulo.id ? 'page' : undefined}
            onFocus={(evento) => {
              if (navegacionRef.current) centrarOpcion(navegacionRef.current, evento.currentTarget)
            }}
            onClick={() => alCambiar(modulo.id)}
          >
            {iconosSvg ? <IconoModulo modulo={modulo.id} /> : <i aria-hidden="true">{modulo.icono}</i>}
            <span>{modulo.texto}</span>
          </button>
        ))}
      </nav>

      <div className="rail-user">
        <span>{usuario?.nombreUsuario.slice(0, 2).toUpperCase() || 'ZT'}</span>
        <div><b>{usuario?.nombreUsuario || 'Usuario'}</b><small>{usuario?.roles.join(', ') || 'Administración'}</small></div>
      </div>
    </aside>
  )
}
