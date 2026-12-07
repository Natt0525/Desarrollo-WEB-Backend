import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import type { CampoFormulario } from './tipos'
import './estilos/formulario.css'

type PropiedadesDialogo = {
  titulo: string
  alCerrar: () => void
  children: ReactNode
  gestionarFoco?: boolean
}

export function DialogoTaller({ titulo, alCerrar, children, gestionarFoco = false }: PropiedadesDialogo) {
  const dialogoRef = useRef<HTMLDivElement>(null)
  const tituloId = useId()

  useEffect(() => {
    const focoAnterior = document.activeElement as HTMLElement | null
    const desbordeAnterior = document.body.style.overflow
    const fondo = gestionarFoco
      ? [...document.querySelectorAll<HTMLElement>('.sales-shell > .sales-rail, .sales-shell > .sales-workspace')]
      : []
    document.body.style.overflow = 'hidden'
    fondo.forEach((elemento) => elemento.setAttribute('inert', ''))
    dialogoRef.current?.querySelector<HTMLElement>('.workshop-dialog button, .workshop-dialog input')?.focus()

    const controlarTeclado = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') alCerrar()
      if (evento.key !== 'Tab') return

      const selector = 'button:not(:disabled), input:not(:disabled), textarea, select, a[href]'
      const controles = [...(dialogoRef.current?.querySelectorAll<HTMLElement>(selector) ?? [])]
        .filter((control) => control.getClientRects().length)
      const primero = controles[0]
      const ultimo = controles.at(-1)

      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault()
        ultimo?.focus()
      }
      if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault()
        primero?.focus()
      }
    }

    document.addEventListener('keydown', controlarTeclado)
    return () => {
      document.body.style.overflow = desbordeAnterior
      fondo.forEach((elemento) => elemento.removeAttribute('inert'))
      document.removeEventListener('keydown', controlarTeclado)
      focoAnterior?.focus()
    }
  }, [alCerrar, gestionarFoco])

  return (
    <div className="workshop-modal" ref={dialogoRef} role="dialog" aria-modal="true" aria-labelledby={tituloId}>
      <button className="workshop-backdrop" type="button" aria-label="Cerrar" onClick={alCerrar} />
      <section className="workshop-dialog">
        <header>
          <h2 id={tituloId}>{titulo}</h2>
          <button type="button" onClick={alCerrar} aria-label="Cerrar panel">
            {gestionarFoco ? (
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            ) : '×'}
          </button>
        </header>
        {children}
      </section>
    </div>
  )
}

type PropiedadesFormulario = {
  titulo: string
  campos: CampoFormulario[]
  alCerrar: () => void
  alGuardar: (datos: FormData) => void | Promise<void>
  agrupar?: boolean
  gestionarFoco?: boolean
}

export default function FormularioTaller({ titulo, campos, alCerrar, alGuardar, agrupar = false, gestionarFoco = false }: PropiedadesFormulario) {
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const errorRef = useRef<HTMLParagraphElement>(null)

  const guardar = async (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault()

    try {
      setGuardando(true)
      setError('')
      const datos = new FormData(evento.currentTarget)
      for (const campo of campos) {
        if (campo.obligatorio && !String(datos.get(campo.nombre) ?? '').trim()) {
          throw new Error(`Completa ${campo.etiqueta.toLowerCase()}`)
        }
      }
      await alGuardar(datos)
    } catch (motivo) {
      setError(motivo instanceof Error ? motivo.message : 'Revisa los datos.')
      window.requestAnimationFrame(() => errorRef.current?.focus())
    } finally {
      setGuardando(false)
    }
  }

  const mostrarCampo = (campo: CampoFormulario) => (
    <label key={campo.nombre}>
      <span>{campo.etiqueta}</span>
      {campo.opciones ? (
        <select name={campo.nombre} defaultValue={campo.valor} required={campo.obligatorio}>
          {campo.opciones.map((opcion) => <option key={opcion}>{opcion}</option>)}
        </select>
      ) : campo.tipo === 'textarea' ? (
        <textarea name={campo.nombre} defaultValue={campo.valor} required={campo.obligatorio} />
      ) : (
        <input
          name={campo.nombre}
          type={campo.tipo || 'text'}
          min={campo.minimo}
          max={campo.maximo}
          step={campo.tipo === 'number' ? '0.01' : undefined}
          defaultValue={campo.valor}
          required={campo.obligatorio}
          multiple={campo.multiple}
          accept={campo.accept}
        />
      )}
    </label>
  )

  const grupos = agrupar
    ? [...new Set(campos.map((campo) => campo.grupo).filter((grupo): grupo is string => Boolean(grupo)))]
    : []

  return (
    <DialogoTaller titulo={titulo} alCerrar={alCerrar} gestionarFoco={gestionarFoco}>
      <form className="workshop-form" onSubmit={guardar}>
        {grupos.length > 0 ? grupos.map((grupo) => (
          <fieldset className="workshop-form-section" key={grupo}>
            <legend>{grupo}</legend>
            {campos.filter((campo) => campo.grupo === grupo).map(mostrarCampo)}
          </fieldset>
        )) : campos.map(mostrarCampo)}
        {error && <p ref={errorRef} role="alert" tabIndex={-1} className="form-error">{error}</p>}
        <button className="op-primary" type="submit" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
      </form>
    </DialogoTaller>
  )
}
