import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import sinFoto from '../../../assets/no-photo.svg'
import { NavegacionAdmin } from '../compartido/NavegacionAdmin'
import FormularioTaller from '../compartido/FormularioTaller'
import { useEstadoTemporal } from '../compartido/estadoTemporal'
import { crearCodigo, leerImagen, leerTexto, moneda } from '../compartido/formatos'
import type { ModuloAdmin } from '../compartido/tipos'
import { camposPantalla } from './camposPantalla'
import { estadoStock, imagenPantalla, pantallasIniciales } from './datosPantallas'
import type { Pantalla, TecnologiaPantalla, VistaPantalla } from './modelo'
import '../estilos/panel-admin.css'
import '../estilos/pantallas.css'

type Propiedades = {
  alCambiarModulo: (modulo: ModuloAdmin) => void
  alSalir: () => void
}

type CampoVentaPantalla = 'cliente' | 'cantidad' | 'precioVenta' | 'confirmacion'
type ErroresVentaPantalla = Partial<Record<CampoVentaPantalla | 'general', string>>

const tecnologias: Array<'Todas' | TecnologiaPantalla> = ['Todas', 'LCD', 'Incell', 'AMOLED']

const camposPantallaAgrupados = camposPantalla.map((campo) => ({
  ...campo,
  grupo: ['marca', 'modelo', 'compatibilidad'].includes(campo.nombre)
    ? 'Identificación y compatibilidad'
    : ['tecnologia', 'marco', 'panelOriginal', 'calidad'].includes(campo.nombre)
      ? 'Tecnología y presentación'
      : ['stock', 'precio', 'costo', 'ubicacion'].includes(campo.nombre)
        ? 'Inventario y precios'
        : 'Control interno',
}))

function crearPantalla(
  datos: FormData,
  existente?: Pick<Pantalla, 'id' | 'stock' | 'imagen'>,
): Pantalla {
  const stock = existente?.stock ?? Number(leerTexto(datos, 'stock'))
  if (!Number.isInteger(stock)) throw new Error('El stock debe ser un número entero.')

  return {
    id: existente?.id ?? crearCodigo('PT'),
    marca: leerTexto(datos, 'marca'),
    modelo: leerTexto(datos, 'modelo'),
    compatibilidad: leerTexto(datos, 'compatibilidad'),
    tecnologia: leerTexto(datos, 'tecnologia') as TecnologiaPantalla,
    tieneMarco: leerTexto(datos, 'marco') === 'Con marco',
    panelOriginal: leerTexto(datos, 'panelOriginal') === 'Sí',
    calidad: leerTexto(datos, 'calidad'),
    stock,
    precio: Number(leerTexto(datos, 'precio')),
    costo: Number(leerTexto(datos, 'costo')),
    proveedor: leerTexto(datos, 'proveedor'),
    garantia: leerTexto(datos, 'garantia'),
    ubicacion: leerTexto(datos, 'ubicacion'),
    notas: leerTexto(datos, 'notas'),
    imagen: leerImagen(datos, existente?.imagen ?? sinFoto),
  }
}

export default function PantallasPanel({ alCambiarModulo, alSalir }: Propiedades) {
  const [pantallas, setPantallas] = useEstadoTemporal('pantallas', pantallasIniciales)
  const [seleccionadaId, setSeleccionadaId] = useState(pantallasIniciales[0].id)
  const [busqueda, setBusqueda] = useState('')
  const [tecnologia, setTecnologia] = useState<'Todas' | TecnologiaPantalla>('Todas')
  const [vista, setVista] = useState<VistaPantalla>(null)
  const [aviso, setAviso] = useState('')
  const [registrando, setRegistrando] = useState(false)
  const [editando, setEditando] = useState(false)
  const [ajustandoStock, setAjustandoStock] = useState(false)
  const [erroresVenta, setErroresVenta] = useState<ErroresVentaPantalla>({})
  const shellRef = useRef<HTMLElement>(null)
  const drawerRef = useRef<HTMLElement>(null)
  const origenVistaRef = useRef<HTMLElement | null>(null)

  const cerrarRegistro = useCallback(() => setRegistrando(false), [])
  const cerrarVista = useCallback(() => {
    setVista(null)
    setErroresVenta({})
  }, [])
  const pantalla = pantallas.find((item) => item.id === seleccionadaId) ?? pantallas[0]
  const dialogoAbierto = Boolean(vista)

  const abrirVista = (siguienteVista: Exclude<VistaPantalla, null>) => {
    if (!vista) origenVistaRef.current = document.activeElement as HTMLElement | null
    setVista(siguienteVista)
  }
  const camposEdicion = useMemo(() => {
    const valores: Record<string, string | number> = {
      marca: pantalla.marca,
      modelo: pantalla.modelo,
      compatibilidad: pantalla.compatibilidad,
      tecnologia: pantalla.tecnologia,
      marco: pantalla.tieneMarco ? 'Con marco' : 'Sin marco',
      panelOriginal: pantalla.panelOriginal ? 'Sí' : 'No',
      calidad: pantalla.calidad,
      precio: pantalla.precio,
      costo: pantalla.costo,
      proveedor: pantalla.proveedor,
      garantia: pantalla.garantia,
      ubicacion: pantalla.ubicacion,
      notas: pantalla.notas,
    }

    return camposPantallaAgrupados
      .filter((campo) => campo.nombre !== 'stock' && campo.nombre !== 'imagen')
      .map((campo) => ({ ...campo, valor: valores[campo.nombre] }))
  }, [pantalla])

  const camposStock = useMemo(() => ([{
    nombre: 'stock',
    etiqueta: `Nuevo stock · actualmente ${pantalla.stock} unidades`,
    tipo: 'number',
    minimo: 0,
    obligatorio: true,
    valor: pantalla.stock,
  }]), [pantalla.stock])

  const filtradas = useMemo(() => pantallas.filter((item) => {
    const texto = `${item.marca} ${item.modelo} ${item.compatibilidad} ${item.id}`.toLowerCase()
    return texto.includes(busqueda.toLowerCase()) && (tecnologia === 'Todas' || item.tecnologia === tecnologia)
  }), [busqueda, pantallas, tecnologia])

  const unidades = pantallas.reduce((total, item) => total + item.stock, 0)
  const stockBajo = pantallas.filter((item) => item.stock > 0 && item.stock <= 2).length
  const valorInventario = pantallas.reduce((total, item) => total + item.stock * item.costo, 0)

  useEffect(() => {
    if (!dialogoAbierto) return
    const desbordeAnterior = document.body.style.overflow
    const fondo = [...(shellRef.current?.querySelectorAll<HTMLElement>('.sales-rail, .sales-workspace') ?? [])]
    document.body.style.overflow = 'hidden'
    fondo.forEach((elemento) => elemento.setAttribute('inert', ''))
    window.requestAnimationFrame(() => drawerRef.current?.querySelector<HTMLElement>('button')?.focus())

    const controlarTeclado = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        cerrarVista()
        return
      }
      if (evento.key !== 'Tab') return

      const selector = 'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href]'
      const controles = [...(drawerRef.current?.querySelectorAll<HTMLElement>(selector) ?? [])]
        .filter((control) => control.getClientRects().length > 0)
      const primero = controles[0]
      const ultimo = controles.at(-1)

      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault()
        ultimo?.focus()
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault()
        primero?.focus()
      }
    }

    window.addEventListener('keydown', controlarTeclado)
    return () => {
      document.body.style.overflow = desbordeAnterior
      fondo.forEach((elemento) => elemento.removeAttribute('inert'))
      window.removeEventListener('keydown', controlarTeclado)
      origenVistaRef.current?.focus()
    }
  }, [dialogoAbierto, cerrarVista])

  const registrar = (datos: FormData) => {
    const nueva = crearPantalla(datos)
    setPantallas((actuales) => [nueva, ...actuales])
    setSeleccionadaId(nueva.id)
    setBusqueda('')
    setTecnologia('Todas')
    cerrarRegistro()
    setAviso('Pantalla registrada en esta sesión.')
  }

  const editarPantalla = (datos: FormData) => {
    const actualizada = crearPantalla(datos, {
      id: pantalla.id,
      stock: pantalla.stock,
      imagen: imagenPantalla(pantalla),
    })

    setPantallas((actuales) => actuales.map((item) => (
      item.id === pantalla.id ? actualizada : item
    )))
    setEditando(false)
    setAviso(`Datos de ${actualizada.modelo} actualizados temporalmente.`)
  }

  const ajustarStock = (datos: FormData) => {
    const nuevoStock = Number(leerTexto(datos, 'stock'))
    if (!Number.isInteger(nuevoStock) || nuevoStock < 0) {
      throw new Error('El stock debe ser un número entero igual o mayor que cero.')
    }

    const stockAnterior = pantalla.stock
    setPantallas((actuales) => actuales.map((item) => (
      item.id === pantalla.id ? { ...item, stock: nuevoStock } : item
    )))
    setAjustandoStock(false)
    setAviso(`Stock de ${pantalla.modelo} ajustado de ${stockAnterior} a ${nuevoStock} unidades.`)
  }

  const abrirEdicion = () => {
    cerrarVista()
    setEditando(true)
  }

  const abrirAjusteStock = () => {
    cerrarVista()
    setAjustandoStock(true)
  }

  const seleccionar = (id: string) => {
    setSeleccionadaId(id)
    if (window.matchMedia('(max-width: 1050px)').matches) abrirVista('ficha')
  }

  const limpiarErrorVenta = (campo: CampoVentaPantalla) => {
    setErroresVenta((actuales) => {
      const siguientes = { ...actuales }
      delete siguientes[campo]
      delete siguientes.general
      return siguientes
    })
  }

  const vender = (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    const formulario = evento.currentTarget
    const datos = new FormData(formulario)
    const cantidad = Number(leerTexto(datos, 'cantidad'))
    const cliente = leerTexto(datos, 'cliente')
    const precio = Number(leerTexto(datos, 'precioVenta'))
    const confirmacion = datos.get('confirmacion') === 'on'

    const nuevosErrores: ErroresVentaPantalla = {}
    if (!cliente) nuevosErrores.cliente = 'Ingresa el nombre del cliente.'
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > pantalla.stock) nuevosErrores.cantidad = `Ingresa una cantidad entre 1 y ${pantalla.stock}.`
    if (!Number.isFinite(precio) || precio <= 0) nuevosErrores.precioVenta = 'Ingresa un precio mayor a cero.'
    if (!confirmacion) nuevosErrores.confirmacion = 'Confirma la verificación del modelo, la tecnología y el flex.'

    if (Object.keys(nuevosErrores).length) {
      setErroresVenta(nuevosErrores)
      const primerCampo = (['cliente', 'cantidad', 'precioVenta', 'confirmacion'] as CampoVentaPantalla[]).find((campo) => nuevosErrores[campo])
      window.requestAnimationFrame(() => {
        if (primerCampo) (formulario.elements.namedItem(primerCampo) as HTMLElement | null)?.focus()
      })
      return
    }

    setErroresVenta({})
    setPantallas((actuales) => actuales.map((item) => (
      item.id === pantalla.id ? { ...item, stock: item.stock - cantidad } : item
    )))
    setAviso(`Venta registrada: ${cantidad} pantalla${cantidad > 1 ? 's' : ''} para ${cliente}, Bs ${moneda.format(precio * cantidad)}.`)
    cerrarVista()
  }

  const ficha = (
    <>
      <div className="screen-detail-hero">
        <div className="screen-photo"><img src={imagenPantalla(pantalla)} alt={`Pantalla de repuesto compatible con ${pantalla.modelo}`} width="220" height="235" /><span>{pantalla.tecnologia}</span></div>
        <div><small>{pantalla.id} · {pantalla.marca}</small><h2>{pantalla.modelo}</h2><p>{pantalla.calidad}</p><b>Bs {moneda.format(pantalla.precio)}</b></div>
      </div>
      <div className="screen-facts">
        <div><span>Compatibilidad</span><b>{pantalla.compatibilidad}</b></div>
        <div><span>Presentación</span><b>{pantalla.tieneMarco ? 'Con marco' : 'Sin marco'}</b></div>
        <div><span>Procedencia del panel</span><b>{pantalla.panelOriginal ? 'Panel original con glass cambiado' : pantalla.calidad}</b></div>
        <div><span>Disponibilidad</span><b>{pantalla.stock} unidades · {estadoStock(pantalla.stock)}</b></div>
      </div>
      <section className="screen-private" aria-label="Datos privados de la pantalla">
        <div><span>Proveedor privado</span><b>{pantalla.proveedor}</b></div>
        <div><span>Cobertura</span><b>{pantalla.garantia}</b></div>
        <div><span>Ubicación</span><b>{pantalla.ubicacion}</b></div>
      </section>
      <div className="screen-note"><span>Control antes de instalar</span><p>{pantalla.notas}</p></div>
      <div className="screen-management-actions">
        <button type="button" onClick={abrirEdicion}>Editar referencia</button>
        <button type="button" onClick={abrirAjusteStock}>Ajustar stock</button>
      </div>
      <button className="drawer-primary" type="button" disabled={pantalla.stock === 0} onClick={() => abrirVista('venta')}>
        {pantalla.stock === 0 ? 'Sin stock para vender' : 'Vender esta pantalla'}
      </button>
    </>
  )

  return (
    <main className="sales-shell screen-shell" ref={shellRef}>
      <NavegacionAdmin activo="pantallas" alCambiar={alCambiarModulo} alSalir={alSalir} iconosSvg />

      <section className="sales-workspace screen-workspace">
        <header className="sales-topbar">
          <div><h1>Inventario de pantallas</h1><span>Compatibilidad y stock listos para mostrador</span></div>
          <div className="sales-top-actions"><button type="button" onClick={() => setRegistrando(true)}>+ Registrar pantalla</button><button className="exit-dashboard" type="button" onClick={alSalir}>Salir</button></div>
        </header>

        <section className="screen-totals" aria-label="Resumen del inventario">
          <div><span>Unidades disponibles</span><b>{unidades}</b></div>
          <div><span>Referencias con stock bajo</span><b>{stockBajo}</b></div>
          <div><span>Valor invertido</span><b>Bs {moneda.format(valorInventario)}</b></div>
        </section>

        <div className="inventory-toolbar screen-toolbar">
          <label className="inventory-search"><span>Buscar</span><input type="search" value={busqueda} onChange={(evento) => setBusqueda(evento.target.value)} placeholder="Marca, modelo o código compatible" /></label>
          <div className="status-filters" role="group" aria-label="Filtrar por tecnología">
            {tecnologias.map((opcion) => <button className={tecnologia === opcion ? 'active' : ''} aria-pressed={tecnologia === opcion} type="button" key={opcion} onClick={() => setTecnologia(opcion)}>{opcion}</button>)}
          </div>
        </div>

        {aviso && <div className="dashboard-notice" role="status"><span>{aviso}</span><button type="button" onClick={() => setAviso('')}>Cerrar</button></div>}

        <div className="screen-layout">
          <section className="screen-catalog" aria-labelledby="inventario-pantallas-titulo">
            <h2 className="sr-only" id="inventario-pantallas-titulo">Pantallas registradas</h2>
            <div className="catalog-heading"><span role="status" aria-live="polite">{filtradas.length} referencias</span><span>Selecciona una pieza para revisar o vender</span></div>
            {filtradas.length ? (
              <table className="screen-table">
                <caption className="sr-only">Inventario de pantallas filtrado por referencia, disponibilidad y precio</caption>
                <thead><tr className="screen-table-head"><th scope="col">Imagen</th><th scope="col">Pantalla compatible</th><th scope="col">Disponibilidad</th><th scope="col">Precio</th></tr></thead>
                <tbody>
                  {filtradas.map((item) => (
                    <tr className={`screen-row technology-${item.tecnologia.toLowerCase()} ${pantalla.id === item.id ? 'selected' : ''}`} key={item.id}>
                      <td className="screen-thumb"><img src={imagenPantalla(item)} alt={`Módulo de pantalla para ${item.modelo}`} width="92" height="88" loading="lazy" /><i>{item.tecnologia}</i></td>
                      <th className="screen-identity" scope="row">
                        <button type="button" aria-pressed={pantalla.id === item.id} onClick={() => seleccionar(item.id)}>
                          <small>{item.id} · {item.marca}</small><b>{item.modelo}</b><em>{item.compatibilidad}</em><u>{item.tieneMarco ? 'Con marco' : 'Sin marco'}{item.panelOriginal ? ' · panel original' : ''}</u>
                          {pantalla.id === item.id && <span className="selection-mark">Seleccionada</span>}
                        </button>
                      </th>
                      <td className={`screen-stock ${item.stock === 0 ? 'out' : item.stock <= 2 ? 'low' : ''}`} data-label="Disponibilidad"><i aria-hidden="true" />{item.stock} u.<small>{estadoStock(item.stock)}</small></td>
                      <td className="screen-price" data-label="Precio"><b>Bs {moneda.format(item.precio)}</b><button type="button" onClick={() => seleccionar(item.id)}>Ver ficha</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <div className="inventory-empty"><b>No encontramos pantallas.</b><span>Prueba otro modelo o tecnología.</span></div>}
          </section>

          <aside className="screen-inspector" aria-label={`Ficha de ${pantalla.modelo}`}>{ficha}</aside>
        </div>
      </section>

      {vista && (
        <div className="device-overlay" role="dialog" aria-modal="true" aria-labelledby="detalle-pantalla-titulo" aria-describedby="detalle-pantalla-descripcion">
          <button className="overlay-backdrop" type="button" onClick={cerrarVista} aria-label="Cerrar ventana" />
          <section className="detail-drawer screen-drawer" ref={drawerRef}>
            <header><div><span>{pantalla.id}</span><h2 id="detalle-pantalla-titulo">{vista === 'venta' ? 'Registrar venta' : pantalla.modelo}</h2><p id="detalle-pantalla-descripcion">{vista === 'venta' ? `${pantalla.marca} · ${pantalla.tecnologia}` : 'Compatibilidad, calidad y datos privados de esta pieza'}</p></div><button type="button" onClick={cerrarVista} aria-label="Cerrar panel"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18" /></svg></button></header>
            {vista === 'ficha' ? ficha : (
              <form className="sale-form screen-sale-form" onSubmit={vender} noValidate>
                <div className="sale-summary"><img src={imagenPantalla(pantalla)} alt={`Pantalla para ${pantalla.modelo}`} /><div><b>{pantalla.modelo}</b><span>{pantalla.tecnologia} · {pantalla.tieneMarco ? 'con marco' : 'sin marco'}</span><strong>Bs {moneda.format(pantalla.precio)}</strong></div></div>
                {Object.keys(erroresVenta).length > 0 && <p className="sale-form-error" role="alert">Revisa los campos marcados para continuar.</p>}
                <label><span>Cliente</span><input name="cliente" placeholder="Nombre completo" required aria-invalid={Boolean(erroresVenta.cliente)} aria-describedby={erroresVenta.cliente ? 'error-pantalla-cliente' : undefined} onChange={() => limpiarErrorVenta('cliente')} />{erroresVenta.cliente && <small className="sale-field-error" id="error-pantalla-cliente">{erroresVenta.cliente}</small>}</label>
                <div className="sale-form-pair"><label><span>Cantidad</span><input name="cantidad" type="number" min="1" max={pantalla.stock} defaultValue="1" required aria-invalid={Boolean(erroresVenta.cantidad)} aria-describedby={erroresVenta.cantidad ? 'error-pantalla-cantidad' : undefined} onChange={() => limpiarErrorVenta('cantidad')} />{erroresVenta.cantidad && <small className="sale-field-error" id="error-pantalla-cantidad">{erroresVenta.cantidad}</small>}</label><label><span>Precio unitario en Bs</span><input name="precioVenta" type="number" min="0.01" step="0.01" defaultValue={pantalla.precio} required aria-invalid={Boolean(erroresVenta.precioVenta)} aria-describedby={erroresVenta.precioVenta ? 'error-pantalla-precio' : undefined} onChange={() => limpiarErrorVenta('precioVenta')} />{erroresVenta.precioVenta && <small className="sale-field-error" id="error-pantalla-precio">{erroresVenta.precioVenta}</small>}</label></div>
                <label><span>Destino</span><select name="destino" defaultValue="Venta de repuesto"><option>Venta de repuesto</option></select></label>
                <label><span>Método de pago</span><select name="metodoPago" defaultValue="Efectivo"><option>Efectivo</option><option>QR</option><option>Transferencia</option><option>Mixto</option></select></label>
                <label><span>Observaciones</span><textarea name="notas" placeholder="Prueba realizada, garantía o técnico responsable" /></label>
                <label className="sale-check"><input name="confirmacion" type="checkbox" required aria-invalid={Boolean(erroresVenta.confirmacion)} aria-describedby={erroresVenta.confirmacion ? 'error-pantalla-confirmacion' : undefined} onChange={() => limpiarErrorVenta('confirmacion')} /><span>Confirmo que modelo, tecnología y flex fueron verificados antes de entregar.</span></label>
                {erroresVenta.confirmacion && <small className="sale-field-error" id="error-pantalla-confirmacion">{erroresVenta.confirmacion}</small>}
                <button className="drawer-primary" type="submit">Confirmar venta y descontar stock</button>
                <small>La venta quedará registrada con su movimiento, garantía y proveedor.</small>
              </form>
            )}
          </section>
        </div>
      )}

      {registrando && <FormularioTaller titulo="Registrar pantalla" campos={camposPantallaAgrupados} alCerrar={cerrarRegistro} alGuardar={registrar} agrupar gestionarFoco />}
      {editando && <FormularioTaller titulo={`Editar ${pantalla.modelo}`} campos={camposEdicion} alCerrar={() => setEditando(false)} alGuardar={editarPantalla} agrupar gestionarFoco />}
      {ajustandoStock && <FormularioTaller titulo="Ajustar stock de pantalla" campos={camposStock} alCerrar={() => setAjustandoStock(false)} alGuardar={ajustarStock} gestionarFoco />}
    </main>
  )
}
