import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import sinFoto from '../../../../assets/no-photo.svg'
import { NavegacionAdmin } from '../../compartido/NavegacionAdmin'
import FormularioTaller from '../../compartido/FormularioTaller'
import { CamposPagoVenta } from '../../compartido/CamposPagoVenta'
import { ComprobanteVenta } from '../../compartido/ComprobanteVenta'
import { leerPagosVenta, registrarVenta, type ComprobanteVenta as DatosComprobanteVenta } from '../../compartido/apiVentas'
import { leerArchivosImagen, leerTexto, moneda, normalizarTelefono } from '../../compartido/formatos'
import type { ModuloAdmin } from '../../compartido/tipos'
import {
  actualizarPantalla,
  ajustarStockPantalla,
  listarPantallas,
  registrarPantalla,
  subirFotosPantalla,
  type DatosPantallaApi,
} from './apiPantallas'
import { camposPantalla } from './camposPantalla'
import { estadoStock, imagenPantalla } from './datosPantallas'
import type { Pantalla, TecnologiaPantalla, VistaPantalla } from './modelo'
import '../../compartido/estilos/panel-admin.css'
import './pantallas.css'

type Propiedades = {
  alCambiarModulo: (modulo: ModuloAdmin) => void
  alSalir: () => void
}

type CampoVentaPantalla = 'cliente' | 'telefono' | 'cantidad' | 'precioVenta' | 'pago' | 'confirmacion'
type ErroresVentaPantalla = Partial<Record<CampoVentaPantalla | 'general', string>>

const tecnologias: Array<'Todas' | TecnologiaPantalla> = ['Todas', 'LCD', 'Incell', 'AMOLED']

const camposPantallaAgrupados = camposPantalla.map((campo) => ({
  ...campo,
  grupo: ['marca', 'modelo'].includes(campo.nombre)
    ? 'Identificación de la referencia'
    : campo.nombre === 'compatibilidad'
      ? 'Compatibilidad de modelos'
    : ['tecnologia', 'marco', 'panelOriginal', 'calidad'].includes(campo.nombre)
      ? 'Tecnología y características'
      : ['stock', 'precio', 'costo'].includes(campo.nombre)
        ? 'Inventario y precios'
        : 'Control interno y fotografías',
}))

function crearDatosPantalla(datos: FormData, stock?: number): DatosPantallaApi {
  const marca = leerTexto(datos, 'marca')
  const modelo = leerTexto(datos, 'modelo')
  const codigos = leerTexto(datos, 'compatibilidad')
    .split('/')
    .map((codigo) => codigo.trim())
    .filter(Boolean)
  return {
    marca,
    modelo,
    tecnologia: leerTexto(datos, 'tecnologia') as TecnologiaPantalla,
    tieneMarco: leerTexto(datos, 'marco') === 'Con marco',
    panelOriginal: leerTexto(datos, 'panelOriginal') === 'Sí',
    calidad: leerTexto(datos, 'calidad'),
    stock: stock ?? Number(leerTexto(datos, 'stock')),
    precio: Number(leerTexto(datos, 'precio')),
    costo: Number(leerTexto(datos, 'costo')),
    proveedor: leerTexto(datos, 'proveedor'),
    garantia: leerTexto(datos, 'garantia'),
    ubicacion: leerTexto(datos, 'ubicacion'),
    notas: leerTexto(datos, 'notas'),
    compatibilidades: (codigos.length ? codigos : [modelo]).map((codigoModelo) => ({
      marca,
      modelo,
      codigoModelo,
    })),
  }
}

const pantallaVacia: Pantalla = {
  id: '', marca: '', modelo: '', compatibilidad: '', tecnologia: 'LCD',
  tieneMarco: false, panelOriginal: false, calidad: '', stock: 0, precio: 0,
  imagen: sinFoto, costo: 0, proveedor: '', garantia: '', ubicacion: '', notas: '',
}

export default function PantallasPanel({ alCambiarModulo, alSalir }: Propiedades) {
  const [pantallas, setPantallas] = useState<Pantalla[]>([])
  const [seleccionadaId, setSeleccionadaId] = useState('')
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [tecnologia, setTecnologia] = useState<'Todas' | TecnologiaPantalla>('Todas')
  const [vista, setVista] = useState<VistaPantalla>(null)
  const [aviso, setAviso] = useState('')
  const [registrando, setRegistrando] = useState(false)
  const [editando, setEditando] = useState(false)
  const [ajustandoStock, setAjustandoStock] = useState(false)
  const [fotoSeleccionada, setFotoSeleccionada] = useState<string | null>(null)
  const [erroresVenta, setErroresVenta] = useState<ErroresVentaPantalla>({})
  const [guardandoVenta, setGuardandoVenta] = useState(false)
  const [comprobante, setComprobante] = useState<DatosComprobanteVenta | null>(null)
  const shellRef = useRef<HTMLElement>(null)
  const drawerRef = useRef<HTMLElement>(null)
  const origenVistaRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    let vigente = true
    listarPantallas()
      .then((registros) => {
        if (!vigente) return
        setPantallas(registros)
        setSeleccionadaId(registros[0]?.id ?? '')
      })
      .catch((motivo: unknown) => {
        if (vigente) setErrorCarga(motivo instanceof Error ? motivo.message : 'No se pudo cargar el inventario.')
      })
      .finally(() => {
        if (vigente) setCargando(false)
      })
    return () => { vigente = false }
  }, [])

  const cerrarRegistro = useCallback(() => setRegistrando(false), [])
  const cerrarVista = useCallback(() => {
    setVista(null)
    setErroresVenta({})
  }, [])
  const pantalla = pantallas.find((item) => item.id === seleccionadaId) ?? pantallas[0] ?? pantallaVacia
  const imagenesPantalla = pantalla.imagenes?.length
    ? pantalla.imagenes
    : [imagenPantalla(pantalla)]
  const fotoActiva = fotoSeleccionada && imagenesPantalla.includes(fotoSeleccionada)
    ? fotoSeleccionada
    : imagenesPantalla[0]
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
      .filter((campo) => campo.nombre !== 'stock')
      .map((campo) => ({
        ...campo,
        etiqueta: campo.nombre === 'imagen'
          ? 'Nuevas fotografías · opcional, reemplazan la galería actual (máximo 5)'
          : campo.etiqueta,
        valor: valores[campo.nombre],
      }))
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

  const registrar = async (datos: FormData) => {
    const archivos = leerArchivosImagen(datos, 'imagen')
    let nueva = await registrarPantalla(crearDatosPantalla(datos))
    let errorFoto = ''
    if (archivos.length) {
      try {
        nueva = await subirFotosPantalla(nueva.id, archivos)
      } catch (motivo) {
        errorFoto = motivo instanceof Error ? motivo.message : 'No se pudo guardar la fotografía.'
      }
    }
    setPantallas((actuales) => [nueva, ...actuales])
    setSeleccionadaId(nueva.id)
    setFotoSeleccionada(null)
    setBusqueda('')
    setTecnologia('Todas')
    cerrarRegistro()
    setAviso(errorFoto
      ? `Pantalla registrada sin fotografía: ${errorFoto} Puedes añadirla desde Editar.`
      : 'Pantalla registrada en la base de datos.')
  }

  const editarPantalla = async (datos: FormData) => {
    const { stock: _stock, ...cambios } = crearDatosPantalla(datos, pantalla.stock)
    const archivos = leerArchivosImagen(datos, 'imagen')
    let actualizada = await actualizarPantalla(
      pantalla.id,
      cambios,
    )
    if (archivos.length) actualizada = await subirFotosPantalla(pantalla.id, archivos)

    setPantallas((actuales) => actuales.map((item) => (
      item.id === pantalla.id ? actualizada : item
    )))
    setFotoSeleccionada(null)
    setEditando(false)
    setAviso(`Datos de ${actualizada.modelo} guardados en la base de datos.`)
  }

  const ajustarStock = async (datos: FormData) => {
    const nuevoStock = Number(leerTexto(datos, 'stock'))
    if (!Number.isInteger(nuevoStock) || nuevoStock < 0) {
      throw new Error('El stock debe ser un número entero igual o mayor que cero.')
    }

    const stockAnterior = pantalla.stock
    const actualizada = await ajustarStockPantalla(pantalla.id, nuevoStock)
    setPantallas((actuales) => actuales.map((item) => (
      item.id === pantalla.id ? actualizada : item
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
    setFotoSeleccionada(null)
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

  const vender = async (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    const formulario = evento.currentTarget
    const datos = new FormData(formulario)
    const cantidad = Number(leerTexto(datos, 'cantidad'))
    const cliente = leerTexto(datos, 'cliente')
    const telefono = leerTexto(datos, 'telefono')
    const precio = Number(leerTexto(datos, 'precioVenta'))
    const confirmacion = datos.get('confirmacion') === 'on'
    const resultadoPagos = leerPagosVenta(datos, precio * cantidad)

    const nuevosErrores: ErroresVentaPantalla = {}
    if (cliente.length < 3) nuevosErrores.cliente = 'Ingresa al menos 3 caracteres para el nombre.'
    if (normalizarTelefono(telefono).length < 7) nuevosErrores.telefono = 'Ingresa un teléfono válido de al menos 7 dígitos.'
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > pantalla.stock) nuevosErrores.cantidad = `Ingresa una cantidad entre 1 y ${pantalla.stock}.`
    if (!Number.isFinite(precio) || precio <= 0) nuevosErrores.precioVenta = 'Ingresa un precio mayor a cero.'
    if (resultadoPagos.error) nuevosErrores.pago = resultadoPagos.error
    if (!confirmacion) nuevosErrores.confirmacion = 'Confirma la verificación del modelo, la tecnología y el flex.'

    if (Object.keys(nuevosErrores).length) {
      setErroresVenta(nuevosErrores)
      const primerCampo = (['cliente', 'telefono', 'cantidad', 'precioVenta', 'pago', 'confirmacion'] as CampoVentaPantalla[]).find((campo) => nuevosErrores[campo])
      window.requestAnimationFrame(() => {
        const nombreCampo = primerCampo === 'pago' ? 'modalidadPago' : primerCampo
        if (nombreCampo) (formulario.elements.namedItem(nombreCampo) as HTMLElement | null)?.focus()
      })
      return
    }

    setErroresVenta({})
    setGuardandoVenta(true)
    try {
      const venta = await registrarVenta({
        tipoItem: 'pantalla',
        productoCodigo: pantalla.id,
        cantidad,
        precioUnitario: precio,
        cliente: { nombre: cliente, telefono },
        pagos: resultadoPagos.pagos,
        notas: leerTexto(datos, 'notas'),
      })
      setPantallas((actuales) => actuales.map((item) => (
        item.id === pantalla.id ? { ...item, stock: venta.inventario?.stock ?? item.stock - cantidad } : item
      )))
      setAviso(`Venta ${venta.codigo} registrada correctamente.`)
      cerrarVista()
      setComprobante(venta)
    } catch (motivo) {
      setErroresVenta({
        general: motivo instanceof Error ? motivo.message : 'No se pudo registrar la venta.',
      })
    } finally {
      setGuardandoVenta(false)
    }
  }

  if (cargando || errorCarga || pantallas.length === 0) {
    return (
      <main className="sales-shell screen-shell" ref={shellRef}>
        <NavegacionAdmin activo="pantallas" alCambiar={alCambiarModulo} alSalir={alSalir} iconosSvg />
        <section className="sales-workspace screen-workspace">
          <header className="sales-topbar">
            <div><h1>Inventario de pantallas</h1><span>Datos persistentes de bdtecnico2</span></div>
            <div className="sales-top-actions">
              {!cargando && !errorCarga && <button type="button" onClick={() => setRegistrando(true)}>+ Registrar pantalla</button>}
              <button className="exit-dashboard" type="button" onClick={alSalir}>Salir</button>
            </div>
          </header>
          <div className="inventory-empty" role={errorCarga ? "alert" : "status"}>
            <b>{cargando ? 'Cargando inventario…' : errorCarga ? 'No se pudo conectar con la API.' : 'Todavía no hay pantallas registradas.'}</b>
            <span>{errorCarga || (!cargando && 'Registra la primera referencia para comenzar.')}</span>
            {errorCarga && <button type="button" onClick={() => window.location.reload()}>Reintentar</button>}
          </div>
        </section>
        {registrando && <FormularioTaller titulo="Registrar pantalla" campos={camposPantallaAgrupados} alCerrar={cerrarRegistro} alGuardar={registrar} agrupar gestionarFoco />}
      </main>
    )
  }

  const ficha = (
    <>
      <div className="screen-detail-hero">
        <div className="screen-gallery">
          <div className="screen-photo"><img src={fotoActiva} alt={`Pantalla de repuesto compatible con ${pantalla.modelo}`} width="220" height="235" /><span>{pantalla.tecnologia}</span></div>
          {imagenesPantalla.length > 1 && (
            <div className="screen-photo-thumbnails" role="group" aria-label={`Fotografías de ${pantalla.modelo}`}>
              {imagenesPantalla.map((imagen, indice) => (
                <button
                  className={fotoActiva === imagen ? 'active' : ''}
                  type="button"
                  key={`${imagen}-${indice}`}
                  aria-label={`Mostrar fotografía ${indice + 1} de ${imagenesPantalla.length}`}
                  aria-pressed={fotoActiva === imagen}
                  onClick={() => setFotoSeleccionada(imagen)}
                >
                  <img src={imagen} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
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
                      <td className="screen-price" data-label="Precio"><b>Bs {moneda.format(item.precio)}</b><button type="button" aria-label={`Ver ficha de ${item.modelo}`} onClick={() => seleccionar(item.id)}>Ver ficha</button></td>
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
                <label><span>Teléfono</span><input name="telefono" type="tel" placeholder="Número de contacto" required aria-invalid={Boolean(erroresVenta.telefono)} aria-describedby={erroresVenta.telefono ? 'error-pantalla-telefono' : undefined} onChange={() => limpiarErrorVenta('telefono')} />{erroresVenta.telefono && <small className="sale-field-error" id="error-pantalla-telefono">{erroresVenta.telefono}</small>}</label>
                <div className="sale-form-pair"><label><span>Cantidad</span><input name="cantidad" type="number" min="1" max={pantalla.stock} defaultValue="1" required aria-invalid={Boolean(erroresVenta.cantidad)} aria-describedby={erroresVenta.cantidad ? 'error-pantalla-cantidad' : undefined} onChange={() => limpiarErrorVenta('cantidad')} />{erroresVenta.cantidad && <small className="sale-field-error" id="error-pantalla-cantidad">{erroresVenta.cantidad}</small>}</label><label><span>Precio unitario en Bs</span><input name="precioVenta" type="number" min="0.01" step="0.01" defaultValue={pantalla.precio} required aria-invalid={Boolean(erroresVenta.precioVenta)} aria-describedby={erroresVenta.precioVenta ? 'error-pantalla-precio' : undefined} onChange={() => limpiarErrorVenta('precioVenta')} />{erroresVenta.precioVenta && <small className="sale-field-error" id="error-pantalla-precio">{erroresVenta.precioVenta}</small>}</label></div>
                <label><span>Destino</span><select name="destino" defaultValue="Venta de repuesto"><option>Venta de repuesto</option></select></label>
                <CamposPagoVenta error={erroresVenta.pago} idError="error-pantalla-pago" alCambiar={() => limpiarErrorVenta('pago')} />
                <label><span>Observaciones</span><textarea name="notas" placeholder="Prueba realizada, garantía o técnico responsable" /></label>
                <label className="sale-check"><input name="confirmacion" type="checkbox" required aria-invalid={Boolean(erroresVenta.confirmacion)} aria-describedby={erroresVenta.confirmacion ? 'error-pantalla-confirmacion' : undefined} onChange={() => limpiarErrorVenta('confirmacion')} /><span>Confirmo que modelo, tecnología y flex fueron verificados antes de entregar.</span></label>
                {erroresVenta.confirmacion && <small className="sale-field-error" id="error-pantalla-confirmacion">{erroresVenta.confirmacion}</small>}
                <button className="drawer-primary" type="submit" disabled={guardandoVenta}>{guardandoVenta ? 'Registrando venta…' : 'Confirmar venta y descontar stock'}</button>
                <small>La venta, el pago y la salida de inventario se guardarán juntos.</small>
              </form>
            )}
          </section>
        </div>
      )}

      {registrando && <FormularioTaller titulo="Registrar pantalla" campos={camposPantallaAgrupados} alCerrar={cerrarRegistro} alGuardar={registrar} agrupar gestionarFoco />}
      {editando && <FormularioTaller titulo={`Editar ${pantalla.modelo}`} campos={camposEdicion} alCerrar={() => setEditando(false)} alGuardar={editarPantalla} agrupar gestionarFoco />}
      {ajustandoStock && <FormularioTaller titulo="Ajustar stock de pantalla" campos={camposStock} alCerrar={() => setAjustandoStock(false)} alGuardar={ajustarStock} gestionarFoco />}
      {comprobante && <ComprobanteVenta comprobante={comprobante} alCerrar={() => setComprobante(null)} />}
    </main>
  )
}
