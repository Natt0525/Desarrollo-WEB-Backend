import { useId, useState } from 'react'
import { clasificarContrasena, validarContrasena } from './fortalezaContrasena'
import './estilos/fortaleza-contrasena.css'

type Propiedades = { nombre: string; etiqueta: string; error?: string }

const niveles = {
  debil: { texto: 'Débil', segmentos: 1 },
  intermedia: { texto: 'Intermedia', segmentos: 2 },
  fuerte: { texto: 'Fuerte', segmentos: 3 },
}

export function CampoContrasenaNueva({ nombre, etiqueta, error }: Propiedades) {
  const id = useId()
  const [contrasena, setContrasena] = useState('')
  const longitudValida = contrasena.length >= 10 && contrasena.length <= 128
  const fortaleza = contrasena ? (longitudValida ? clasificarContrasena(contrasena) : 'debil') : null
  const nivel = fortaleza ? niveles[fortaleza] : null
  const ayuda = !contrasena
    ? 'Usa de 10 a 128 caracteres y una contraseña intermedia o fuerte.'
    : validarContrasena(contrasena) ?? (fortaleza === 'fuerte'
      ? 'Cumple los requisitos de una contraseña fuerte.'
      : 'Para hacerla fuerte, usa al menos 12 caracteres con mayúsculas, minúsculas, números y símbolos.')

  return (
    <label className="new-password-field" htmlFor={id}>
      <span>{etiqueta}</span>
      <input
        id={id}
        name={nombre}
        type="password"
        autoComplete="new-password"
        minLength={10}
        maxLength={128}
        required
        value={contrasena}
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-strength ${id}-help${error ? ` ${id}-error` : ''}`}
        onChange={(evento) => {
          const valor = evento.currentTarget.value
          setContrasena(valor)
          evento.currentTarget.setCustomValidity(validarContrasena(valor) ?? '')
        }}
      />
      <span className="password-strength" data-strength={fortaleza ?? 'vacia'}>
        <span className="password-strength-status" id={`${id}-strength`} role="status" aria-live="polite" aria-atomic="true">
          Seguridad: <strong>{nivel?.texto ?? 'Sin evaluar'}</strong>
        </span>
        <span className="password-strength-bars" aria-hidden="true">
          {[1, 2, 3].map((segmento) => <span key={segmento} className={segmento <= (nivel?.segmentos ?? 0) ? 'is-filled' : ''} />)}
        </span>
      </span>
      <span className="password-strength-help" id={`${id}-help`}>{ayuda}</span>
      {error && <small id={`${id}-error`}>{error}</small>}
    </label>
  )
}
