import { useEffect, useRef } from 'react'
import { etiquetasMetodoPago, type ComprobanteVenta as DatosComprobante } from './apiVentas'
import { moneda } from './formatos'
import './estilos/ventas.css'

type Propiedades = { comprobante: DatosComprobante; alCerrar: () => void }

export function ComprobanteVenta({ comprobante, alCerrar }: Propiedades) {
  const dialogoRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const fondo = [...document.querySelectorAll<HTMLElement>('.sales-shell > .sales-rail, .sales-shell > .sales-workspace')]
    const desbordeAnterior = document.body.style.overflow
    fondo.forEach((elemento) => elemento.setAttribute('inert', ''))
    document.body.style.overflow = 'hidden'
    window.requestAnimationFrame(() => dialogoRef.current?.querySelector<HTMLElement>('button')?.focus())
    const teclado = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') alCerrar()
      if (evento.key !== 'Tab') return
      const controles = [...(dialogoRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? [])]
      const primero = controles[0]
      const ultimo = controles.at(-1)
      if (evento.shiftKey && document.activeElement === primero) { evento.preventDefault(); ultimo?.focus() }
      if (!evento.shiftKey && document.activeElement === ultimo) { evento.preventDefault(); primero?.focus() }
    }
    window.addEventListener('keydown', teclado)
    return () => {
      fondo.forEach((elemento) => elemento.removeAttribute('inert'))
      document.body.style.overflow = desbordeAnterior
      window.removeEventListener('keydown', teclado)
    }
  }, [alCerrar])

  return (
    <div className="receipt-layer" role="dialog" aria-modal="true" aria-labelledby="receipt-title">
      <button className="receipt-backdrop" type="button" onClick={alCerrar} aria-label="Cerrar comprobante" />
      <section className="sale-receipt" ref={dialogoRef}>
        <header>
          <div><span>Venta completada</span><h2 id="receipt-title">Comprobante {comprobante.codigo}</h2></div>
          <button type="button" onClick={alCerrar} aria-label="Cerrar comprobante">×</button>
        </header>
        <div className="receipt-brand"><b>ZION TECH</b><span>Comprobante de venta y pago</span></div>
        <dl className="receipt-meta">
          <div><dt>Fecha</dt><dd>{new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(comprobante.fechaVenta))}</dd></div>
          <div><dt>Cliente</dt><dd>{comprobante.cliente?.nombre ?? 'Consumidor final'}</dd></div>
          <div><dt>Teléfono</dt><dd>{comprobante.cliente?.telefono ?? 'No registrado'}</dd></div>
          <div><dt>Atendido por</dt><dd>{comprobante.vendedor}</dd></div>
        </dl>
        <table>
          <caption className="sr-only">Detalle de productos vendidos</caption>
          <thead><tr><th>Detalle</th><th>Cant.</th><th>Precio</th><th>Total</th></tr></thead>
          <tbody>{comprobante.items.map((item) => <tr key={`${item.tipoItem}-${item.productoCodigo}`}><td><b>{item.descripcion}</b><small>{item.productoCodigo}</small></td><td>{item.cantidad}</td><td>Bs {moneda.format(item.precioUnitario)}</td><td>Bs {moneda.format(item.totalLinea)}</td></tr>)}</tbody>
          <tfoot><tr><th colSpan={3}>Total pagado</th><td>Bs {moneda.format(comprobante.total)}</td></tr></tfoot>
        </table>
        <section className="receipt-payments" aria-labelledby="receipt-payments-title">
          <h3 id="receipt-payments-title">Pagos registrados</h3>
          {comprobante.pagos.map((pago, indice) => <p key={`${pago.metodo}-${indice}`}><span>{etiquetasMetodoPago[pago.metodo]}{pago.referencia ? ` · ${pago.referencia}` : ''}</span><b>Bs {moneda.format(pago.monto)}</b></p>)}
        </section>
        {comprobante.notas && <p className="receipt-notes"><b>Observaciones:</b> {comprobante.notas}</p>}
        <footer><button type="button" className="receipt-secondary" onClick={alCerrar}>Cerrar</button><button type="button" className="receipt-primary" onClick={() => window.print()}>Imprimir comprobante</button></footer>
      </section>
    </div>
  )
}
