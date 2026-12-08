import { useState } from 'react'
import { etiquetasMetodoPago, type MetodoPagoVenta } from './apiVentas'
import './estilos/ventas.css'

type Propiedades = {
  error?: string
  alCambiar?: () => void
  idError: string
}

const opciones = Object.entries(etiquetasMetodoPago) as Array<[MetodoPagoVenta, string]>

export function CamposPagoVenta({ error, alCambiar, idError }: Propiedades) {
  const [mixto, setMixto] = useState(false)
  return (
    <fieldset className="sale-payment-fields" aria-describedby={error ? idError : undefined}>
      <legend>Pago</legend>
      <label>
        <span>Modalidad</span>
        <select
          name="modalidadPago"
          value={mixto ? 'mixto' : 'unico'}
          onChange={(evento) => { setMixto(evento.target.value === 'mixto'); alCambiar?.() }}
        >
          <option value="unico">Un solo método</option>
          <option value="mixto">Pago mixto</option>
        </select>
      </label>
      {!mixto ? (
        <div className="sale-payment-grid">
          <label><span>Método</span><select name="metodoPago" defaultValue="efectivo" onChange={alCambiar}>{opciones.map(([valor, etiqueta]) => <option value={valor} key={valor}>{etiqueta}</option>)}</select></label>
          <label><span>Referencia opcional</span><input name="referenciaPago" maxLength={120} placeholder="Número de operación" onChange={alCambiar} /></label>
        </div>
      ) : (
        <div className="sale-mixed-payments">
          <div className="sale-payment-grid">
            <label><span>Primer método</span><select name="primerMetodoPago" defaultValue="efectivo" onChange={alCambiar}>{opciones.map(([valor, etiqueta]) => <option value={valor} key={valor}>{etiqueta}</option>)}</select></label>
            <label><span>Primer monto (Bs)</span><input name="primerMontoPago" type="number" min="0.01" step="0.01" inputMode="decimal" onChange={alCambiar} /></label>
            <label><span>Referencia opcional</span><input name="primeraReferenciaPago" maxLength={120} onChange={alCambiar} /></label>
          </div>
          <div className="sale-payment-grid">
            <label><span>Segundo método</span><select name="segundoMetodoPago" defaultValue="qr" onChange={alCambiar}>{opciones.map(([valor, etiqueta]) => <option value={valor} key={valor}>{etiqueta}</option>)}</select></label>
            <label><span>Segundo monto (Bs)</span><input name="segundoMontoPago" type="number" min="0.01" step="0.01" inputMode="decimal" onChange={alCambiar} /></label>
            <label><span>Referencia opcional</span><input name="segundaReferenciaPago" maxLength={120} onChange={alCambiar} /></label>
          </div>
        </div>
      )}
      {error && <small className="sale-field-error" id={idError}>{error}</small>}
    </fieldset>
  )
}
