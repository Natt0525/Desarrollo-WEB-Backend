import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import sinFoto from "../../../../assets/no-photo.svg";
import { NavegacionAdmin } from "../../compartido/NavegacionAdmin";
import FormularioTaller from "../../compartido/FormularioTaller";
import { CamposPagoVenta } from "../../compartido/CamposPagoVenta";
import { ComprobanteVenta } from "../../compartido/ComprobanteVenta";
import {
  leerPagosVenta,
  registrarVenta,
  type ComprobanteVenta as DatosComprobanteVenta,
} from "../../compartido/apiVentas";
import {
  leerArchivosImagen,
  leerTexto,
  moneda,
  normalizarTelefono,
} from "../../compartido/formatos";
import type { ModuloAdmin } from "../../compartido/tipos";
import {
  actualizarCelular,
  listarCelulares,
  registrarCelular,
  subirFotosCelular,
  type DatosCelularApi,
  type ResultadoRevision,
} from "./apiCelulares";
import { camposCelular } from "./camposCelular";
import type { Celular, EstadoCelular, VistaCelular } from "./modelo";
import "../../compartido/estilos/panel-admin.css";

type Propiedades = {
  alCambiarModulo: (modulo: ModuloAdmin) => void;
  alSalir: () => void;
};

type CampoVenta = "cliente" | "telefono" | "precioVenta" | "pago" | "confirmacion";
type ErroresVenta = Partial<Record<CampoVenta | "general", string>>;

const estados: Array<"Todos" | EstadoCelular> = [
  "Todos",
  "Disponible",
  "Reservado",
  "Vendido",
];

function crearDatosCelular(datos: FormData): DatosCelularApi {
  const resultado = (campo: string) => leerTexto(datos, campo) as ResultadoRevision;
  return {
    marca: leerTexto(datos, "marca"),
    modelo: leerTexto(datos, "modelo"),
    almacenamiento: leerTexto(datos, "almacenamiento"),
    ram: leerTexto(datos, "ram"),
    color: leerTexto(datos, "color"),
    estadoEstetico: leerTexto(datos, "estadoEstetico"),
    bateria: Number(leerTexto(datos, "bateria")),
    precio: Number(leerTexto(datos, "precio")),
    costo: Number(leerTexto(datos, "costo")),
    revisiones: [
      { componente: "Glass", resultado: resultado("glass") },
      { componente: "Pantalla", resultado: resultado("pantalla") },
      { componente: "Batería", resultado: resultado("bateriaComponente") },
    ],
    red: leerTexto(datos, "red"),
    garantia: leerTexto(datos, "garantia"),
    accesorios: leerTexto(datos, "accesorios"),
    imei: leerTexto(datos, "imei"),
    notas: leerTexto(datos, "notas"),
  };
}

const celularVacio: Celular = {
  id: '', marca: '', modelo: '', almacenamiento: '', ram: '', color: '',
  estadoEstetico: '', bateria: 0, precio: 0, costo: 0, estado: 'Disponible',
  imagen: sinFoto, componentes: [], red: '', garantia: '', accesorios: '',
  imei: '', notas: '', especificaciones: [],
};

export default function CelularesPanel({
  alCambiarModulo,
  alSalir,
}: Propiedades) {
  const [celulares, setCelulares] = useState<Celular[]>([]);
  const [seleccionadoId, setSeleccionadoId] = useState("");
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<"Todos" | EstadoCelular>("Todos");
  const [aviso, setAviso] = useState("");
  const [vista, setVista] = useState<VistaCelular>(null);
  const [registrando, setRegistrando] = useState(false);
  const [editando, setEditando] = useState(false);
  const [ajustandoStock, setAjustandoStock] = useState(false);
  const [fotoSeleccionada, setFotoSeleccionada] = useState<string | null>(null);
  const [erroresVenta, setErroresVenta] = useState<ErroresVenta>({});
  const [guardandoVenta, setGuardandoVenta] = useState(false);
  const [comprobante, setComprobante] = useState<DatosComprobanteVenta | null>(null);
  const shellRef = useRef<HTMLElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const origenVistaRef = useRef<HTMLElement | null>(null);
  const [notas, setNotas] = useState<Record<string, string>>({});

  useEffect(() => {
    let vigente = true;
    listarCelulares()
      .then((registros) => {
        if (!vigente) return;
        setCelulares(registros);
        setSeleccionadoId(registros[0]?.id ?? "");
        setNotas(Object.fromEntries(registros.map((item) => [item.id, item.notas])));
      })
      .catch((motivo: unknown) => {
        if (vigente) setErrorCarga(motivo instanceof Error ? motivo.message : "No se pudo cargar el inventario.");
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => { vigente = false; };
  }, []);

  const cerrarRegistro = useCallback(() => setRegistrando(false), []);
  const cerrarVista = useCallback(() => {
    setVista(null);
    setErroresVenta({});
  }, []);
  const celular =
    celulares.find((item) => item.id === seleccionadoId) ?? celulares[0] ?? celularVacio;
  const imagenesCelular = celular.imagenes?.length
    ? celular.imagenes
    : [celular.imagen];
  const fotoActiva =
    fotoSeleccionada && imagenesCelular.includes(fotoSeleccionada)
      ? fotoSeleccionada
      : imagenesCelular[0];
  const disponibles = celulares.filter(
    (item) => item.estado === "Disponible",
  ).length;
  const dialogoAbierto = Boolean(vista);

  const abrirVista = (siguienteVista: Exclude<VistaCelular, null>) => {
    if (!vista)
      origenVistaRef.current = document.activeElement as HTMLElement | null;
    setVista(siguienteVista);
  };

  const camposEdicion = useMemo(() => {
    const componente = (nombre: string) =>
      celular.componentes
        .find((dato) => dato.startsWith(`${nombre}: `))
        ?.slice(nombre.length + 2) ?? "Pendiente de verificar";
    const valores: Record<string, string | number | undefined> = {
      marca: celular.marca,
      modelo: celular.modelo,
      almacenamiento: celular.almacenamiento,
      ram: celular.ram,
      color: celular.color,
      estadoEstetico: celular.estadoEstetico,
      bateria: celular.bateria,
      precio: celular.precio,
      costo: celular.costo,
      imei: celular.imei,
      red: celular.red,
      garantia: celular.garantia,
      accesorios: celular.accesorios,
      glass: componente("Glass"),
      pantalla: componente("Pantalla"),
      bateriaComponente: componente("Batería"),
      notas: notas[celular.id] ?? celular.notas,
      imagenes: undefined,
    };

    return camposCelular.map((campo) => ({
      ...campo,
      etiqueta:
        campo.nombre === "imagenes"
          ? "Nuevas fotografías · opcional, reemplazan las actuales (máximo 5)"
          : campo.etiqueta,
      valor: valores[campo.nombre],
    }));
  }, [celular, notas]);

  const camposStock = useMemo(
    () => [
      {
        nombre: "estado",
        etiqueta: "Nuevo estado · un equipo vendido puede volver al inventario",
        opciones: ["Disponible", "Reservado", "Vendido"],
        valor: celular.estado,
      },
    ],
    [celular.estado],
  );

  const filtrados = useMemo(
    () =>
      celulares.filter((item) => {
        const texto =
          `${item.modelo} ${item.almacenamiento} ${item.id}`.toLowerCase();
        return (
          texto.includes(busqueda.toLowerCase()) &&
          (filtro === "Todos" || item.estado === filtro)
        );
      }),
    [busqueda, celulares, filtro],
  );

  useEffect(() => {
    if (!dialogoAbierto) return;
    const desbordeAnterior = document.body.style.overflow;
    const fondo = [
      ...(shellRef.current?.querySelectorAll<HTMLElement>(
        ".sales-rail, .sales-workspace",
      ) ?? []),
    ];
    document.body.style.overflow = "hidden";
    fondo.forEach((elemento) => elemento.setAttribute("inert", ""));
    window.requestAnimationFrame(() =>
      drawerRef.current?.querySelector<HTMLElement>("button")?.focus(),
    );

    const controlarTeclado = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        cerrarVista();
        return;
      }
      if (evento.key !== "Tab") return;

      const selector =
        "button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href]";
      const controles = [
        ...(drawerRef.current?.querySelectorAll<HTMLElement>(selector) ?? []),
      ].filter((control) => control.getClientRects().length > 0);
      const primero = controles[0];
      const ultimo = controles.at(-1);

      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault();
        ultimo?.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primero?.focus();
      }
    };

    window.addEventListener("keydown", controlarTeclado);
    return () => {
      document.body.style.overflow = desbordeAnterior;
      fondo.forEach((elemento) => elemento.removeAttribute("inert"));
      window.removeEventListener("keydown", controlarTeclado);
      origenVistaRef.current?.focus();
    };
  }, [dialogoAbierto, cerrarVista]);

  const registrar = async (datos: FormData) => {
    const imei = leerTexto(datos, "imei");
    if (!/^\d{15}$/.test(imei))
      throw new Error("El IMEI debe contener 15 dígitos.");
    if (celulares.some((item) => item.imei === imei))
      throw new Error("Ese IMEI ya está registrado.");

    const archivos = leerArchivosImagen(datos, "imagenes");
    let nuevo = await registrarCelular(crearDatosCelular(datos));
    let errorFoto = "";
    if (archivos.length) {
      try {
        nuevo = await subirFotosCelular(nuevo.id, archivos);
      } catch (motivo) {
        errorFoto = motivo instanceof Error ? motivo.message : "No se pudo guardar la fotografía.";
      }
    }
    setCelulares((actuales) => [nuevo, ...actuales]);
    setNotas((actuales) => ({ ...actuales, [nuevo.id]: nuevo.notas }));
    setSeleccionadoId(nuevo.id);
    setBusqueda("");
    setFiltro("Todos");
    cerrarRegistro();
    setAviso(errorFoto
      ? `Celular registrado sin fotografías: ${errorFoto} Puedes añadirlas desde Editar.`
      : "Celular registrado en la base de datos.");
  };

  const editarCelular = async (datos: FormData) => {
    const imei = leerTexto(datos, "imei");
    if (!/^\d{15}$/.test(imei))
      throw new Error("El IMEI debe contener 15 dígitos.");
    if (
      celulares.some((item) => item.id !== celular.id && item.imei === imei)
    ) {
      throw new Error("Ese IMEI ya está registrado en otro equipo.");
    }

    const archivos = leerArchivosImagen(datos, "imagenes");
    let actualizado = await actualizarCelular(celular.id, crearDatosCelular(datos));
    if (archivos.length) actualizado = await subirFotosCelular(celular.id, archivos);

    setCelulares((actuales) =>
      actuales.map((item) => (item.id === celular.id ? actualizado : item)),
    );
    setNotas((actuales) => ({ ...actuales, [celular.id]: actualizado.notas }));
    setEditando(false);
    setAviso(`Datos de ${actualizado.modelo} guardados en la base de datos.`);
  };

  const ajustarDisponibilidad = async (datos: FormData) => {
    const estado = leerTexto(datos, "estado") as EstadoCelular;
    if (!estados.includes(estado))
      throw new Error("Selecciona un estado válido.");

    const actualizado = await actualizarCelular(celular.id, { estado });
    setCelulares((actuales) =>
      actuales.map((item) =>
        item.id === celular.id
          ? { ...actualizado, imagen: item.imagen, imagenes: item.imagenes }
          : item,
      ),
    );
    setAjustandoStock(false);
    setAviso(`${celular.modelo} ahora figura como ${estado.toLowerCase()}.`);
  };

  const seleccionar = (id: string) => {
    setSeleccionadoId(id);
    if (window.matchMedia("(max-width: 1050px)").matches) abrirVista("ficha");
  };

  const limpiarErrorVenta = (campo: CampoVenta) => {
    setErroresVenta((actuales) => {
      const siguientes = { ...actuales };
      delete siguientes[campo];
      delete siguientes.general;
      return siguientes;
    });
  };

  const abrirEdicion = () => {
    cerrarVista();
    setEditando(true);
  };

  const abrirAjusteStock = () => {
    cerrarVista();
    setAjustandoStock(true);
  };

  const guardarNotas = async () => {
    try {
      const actualizado = await actualizarCelular(celular.id, {
        notas: notas[celular.id] ?? "",
      });
      setCelulares((actuales) =>
        actuales.map((item) =>
          item.id === celular.id
            ? { ...actualizado, imagen: item.imagen, imagenes: item.imagenes }
            : item,
        ),
      );
      setAviso(`Notas de ${celular.modelo} guardadas en la base de datos.`);
    } catch (motivo) {
      setAviso(motivo instanceof Error ? motivo.message : "No se pudieron guardar las notas.");
    }
  };

  const vender = async (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const datos = new FormData(formulario);
    const cliente = leerTexto(datos, "cliente");
    const telefono = leerTexto(datos, "telefono");
    const precio = Number(leerTexto(datos, "precioVenta"));
    const resultadoPagos = leerPagosVenta(datos, precio);
    const confirmacion = datos.get("confirmacion") === "on";

    const nuevosErrores: ErroresVenta = {};
    if (cliente.length < 3) nuevosErrores.cliente = "Ingresa al menos 3 caracteres para el nombre.";
    if (normalizarTelefono(telefono).length < 7)
      nuevosErrores.telefono =
        "Ingresa un teléfono válido de al menos 7 dígitos.";
    if (!Number.isFinite(precio) || precio <= 0)
      nuevosErrores.precioVenta = "Ingresa un precio mayor a cero.";
    if (resultadoPagos.error) nuevosErrores.pago = resultadoPagos.error;
    if (!confirmacion) nuevosErrores.confirmacion = "Confirma la verificación del IMEI y del estado del equipo.";
    if (celular.estado === "Vendido")
      nuevosErrores.general =
        "Este equipo ya fue vendido y no puede registrarse nuevamente.";

    if (Object.keys(nuevosErrores).length) {
      setErroresVenta(nuevosErrores);
      const primerCampo = (
        ["cliente", "telefono", "precioVenta", "pago", "confirmacion"] as CampoVenta[]
      ).find((campo) => nuevosErrores[campo]);
      window.requestAnimationFrame(() => {
        const nombreCampo = primerCampo === "pago" ? "modalidadPago" : primerCampo;
        if (nombreCampo)
          (
            formulario.elements.namedItem(nombreCampo) as HTMLElement | null
          )?.focus();
      });
      return;
    }

    setErroresVenta({});
    setGuardandoVenta(true);
    try {
      const venta = await registrarVenta({
        tipoItem: "celular_usado",
        productoCodigo: celular.id,
        cantidad: 1,
        precioUnitario: precio,
        cliente: { nombre: cliente, telefono },
        pagos: resultadoPagos.pagos,
        notas: leerTexto(datos, "notasVenta"),
      });
      setCelulares((actuales) => actuales.map((item) =>
        item.id === celular.id ? { ...item, estado: "Vendido", precio } : item,
      ));
      setAviso(`Venta ${venta.codigo} registrada correctamente.`);
      cerrarVista();
      setComprobante(venta);
    } catch (motivo) {
      setErroresVenta({
        general: motivo instanceof Error ? motivo.message : "No se pudo registrar la venta.",
      });
    } finally {
      setGuardandoVenta(false);
    }
  };

  if (cargando || errorCarga || celulares.length === 0) {
    return (
      <main className="sales-shell phone-shell" ref={shellRef}>
        <NavegacionAdmin activo="celulares" alCambiar={alCambiarModulo} alSalir={alSalir} iconosSvg />
        <section className="sales-workspace">
          <header className="sales-topbar">
            <div><h1>Inventario de celulares</h1><span>Datos persistentes de bdtecnico2</span></div>
            <div className="sales-top-actions">
              {!cargando && !errorCarga && <button type="button" onClick={() => setRegistrando(true)}>+ Registrar celular</button>}
              <button className="exit-dashboard" type="button" onClick={alSalir}>Salir</button>
            </div>
          </header>
          <div className="inventory-ledger inventory-empty" role={errorCarga ? "alert" : "status"}>
            <b>{cargando ? "Cargando inventario…" : errorCarga ? "No se pudo conectar con la API." : "Todavía no hay celulares registrados."}</b>
            <span>{errorCarga || (!cargando && "Registra el primer equipo para comenzar.")}</span>
            {errorCarga && <button type="button" onClick={() => window.location.reload()}>Reintentar</button>}
          </div>
        </section>
        {registrando && (
          <FormularioTaller titulo="Registrar celular" campos={camposCelular} alCerrar={cerrarRegistro} alGuardar={registrar} agrupar gestionarFoco />
        )}
      </main>
    );
  }

  const ficha = (
    <>
      <div className="detail-hero">
        <div className="phone-photo-gallery">
          <img
            className="phone-photo-main"
            src={fotoActiva}
            alt={`${celular.modelo} ${celular.color}`}
          />
          {imagenesCelular.length > 1 && (
            <div
              className="phone-photo-thumbnails"
              aria-label="Fotografías del equipo"
            >
              {imagenesCelular.map((imagen, indice) => (
                <button
                  className={fotoActiva === imagen ? "active" : ""}
                  type="button"
                  key={`${imagen}-${indice}`}
                  aria-label={`Ver fotografía ${indice + 1}`}
                  aria-pressed={fotoActiva === imagen}
                  onClick={() => setFotoSeleccionada(imagen)}
                >
                  <img src={imagen} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div>
          <span>{celular.estado}</span>
          <b>Bs {moneda.format(celular.precio)}</b>
          <small>
            {celular.color} · {celular.estadoEstetico}
          </small>
        </div>
      </div>
      <div className="spec-sheet">
        {celular.especificaciones.map((dato) => (
          <div key={dato.etiqueta}>
            <span>{dato.etiqueta}</span>
            <b>{dato.valor}</b>
          </div>
        ))}
      </div>
      <div className="unit-inspection">
        <h3>Estado de esta unidad</h3>
        <p>
          <span>Salud de batería</span>
          <b>{celular.bateria}%</b>
        </p>
        <p>
          <span>Red</span>
          <b>{celular.red}</b>
        </p>
        <p>
          <span>Garantía ZION TECH</span>
          <b>{celular.garantia}</b>
        </p>
        <p>
          <span>Accesorios</span>
          <b>{celular.accesorios}</b>
        </p>
      </div>
      <div className="detail-note">
        <span>Nota interna</span>
        <p>{notas[celular.id]}</p>
      </div>
      <div className="drawer-management-actions">
        <button type="button" onClick={abrirEdicion}>
          Editar equipo
        </button>
        <button type="button" onClick={abrirAjusteStock}>
          Ajustar stock
        </button>
      </div>
      <button
        className="drawer-primary"
        type="button"
        disabled={celular.estado === "Vendido"}
        onClick={() => abrirVista("venta")}
      >
        {celular.estado === "Vendido"
          ? "Este equipo ya fue vendido"
          : "Vender este equipo"}
      </button>
    </>
  );

  return (
    <main className="sales-shell phone-shell" ref={shellRef}>
      <NavegacionAdmin
        activo="celulares"
        alCambiar={alCambiarModulo}
        alSalir={alSalir}
        iconosSvg
      />

      <section className="sales-workspace">
        <header className="sales-topbar">
          <div>
            <h1>Inventario de celulares</h1>
            <span>{disponibles} equipos disponibles hoy</span>
          </div>
          <div className="sales-top-actions">
            <button type="button" onClick={() => setRegistrando(true)}>
              + Registrar celular
            </button>
            <button className="exit-dashboard" type="button" onClick={alSalir}>
              Salir
            </button>
          </div>
        </header>

        <div className="inventory-toolbar">
          <label className="inventory-search">
            <span>Buscar</span>
            <input
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
              placeholder="Marca, modelo o código"
            />
          </label>
          <div className="status-filters" aria-label="Filtrar inventario">
            {estados.map((estado) => (
              <button
                className={filtro === estado ? "active" : ""}
                aria-pressed={filtro === estado}
                type="button"
                key={estado}
                onClick={() => setFiltro(estado)}
              >
                {estado}
              </button>
            ))}
          </div>
        </div>

        {aviso && (
          <div className="dashboard-notice" role="status">
            <span>{aviso}</span>
            <button type="button" onClick={() => setAviso("")}>
              Cerrar
            </button>
          </div>
        )}

        <div className="sales-grid">
          <section
            className="phone-inventory-table"
            aria-labelledby="inventario-celulares-titulo"
          >
            <h2 className="sr-only" id="inventario-celulares-titulo">
              Equipos registrados
            </h2>
            {filtrados.length ? (
              <table className="inventory-ledger">
                <caption className="sr-only">
                  Inventario de celulares filtrado por equipo, estado, batería y
                  precio
                </caption>
                <thead>
                  <tr className="ledger-head">
                    <th scope="col">Equipo</th>
                    <th scope="col">Estado</th>
                    <th scope="col">Batería</th>
                    <th scope="col">Precio</th>
                  </tr>
                </thead>
                <tbody>
                  {filtrados.map((item) => (
                    <tr
                      className={`ledger-row ${celular.id === item.id ? "selected" : ""}`}
                      key={item.id}
                    >
                      <th className="device-name" scope="row">
                        <button
                          type="button"
                          aria-pressed={celular.id === item.id}
                          onClick={() => seleccionar(item.id)}
                        >
                          <small>{item.id}</small>
                          <b>{item.modelo}</b>
                          <em>
                            {item.almacenamiento} · {item.color}
                          </em>
                          {celular.id === item.id && (
                            <span className="selection-mark">Seleccionado</span>
                          )}
                        </button>
                      </th>
                      <td data-label="Estado">
                        <span>
                          <i
                            className={`status-dot ${item.estado.toLowerCase()}`}
                            aria-hidden="true"
                          />
                          {item.estado}
                        </span>
                      </td>
                      <td className="battery-value" data-label="Batería">
                        <b>{item.bateria}%</b>
                        <i aria-hidden="true">
                          <u style={{ width: `${item.bateria}%` }} />
                        </i>
                      </td>
                      <td className="row-price" data-label="Precio">
                        <b>Bs {moneda.format(item.precio)}</b>
                        <button
                          type="button"
                          onClick={() => seleccionar(item.id)}
                        >
                          Ver ficha
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="inventory-ledger inventory-empty">
                <b>No encontramos equipos.</b>
                <span>Prueba otra marca, modelo o estado.</span>
              </div>
            )}
          </section>

          <aside
            className="device-passport"
            aria-label={`Ficha de ${celular.modelo}`}
          >
            <div className="passport-photo">
              <img
                className="phone-photo-main"
                src={fotoActiva}
                alt={`${celular.modelo} ${celular.color}`}
              />
              <span>{celular.estado}</span>
              {imagenesCelular.length > 1 && (
                <div
                  className="phone-photo-thumbnails"
                  aria-label="Fotografías del equipo"
                >
                  {imagenesCelular.map((imagen, indice) => (
                    <button
                      className={fotoActiva === imagen ? "active" : ""}
                      type="button"
                      key={`${imagen}-${indice}`}
                      aria-label={`Ver fotografía ${indice + 1}`}
                      aria-pressed={fotoActiva === imagen}
                      onClick={() => setFotoSeleccionada(imagen)}
                    >
                      <img src={imagen} alt="" />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="passport-title">
              <div>
                <span>{celular.id}</span>
                <h2>{celular.modelo}</h2>
                <p>
                  {celular.ram} RAM · {celular.almacenamiento} · {celular.color}{" "}
                  · Estado {celular.estadoEstetico}
                </p>
              </div>
            </div>
            <div className="passport-price">
              <span>Precio publicado</span>
              <b>Bs {moneda.format(celular.precio)}</b>
            </div>
            <div className="passport-actions phone-management-actions">
              <button type="button" onClick={() => abrirVista("ficha")}>
                Ficha completa
              </button>
              <button type="button" onClick={abrirEdicion}>
                Editar equipo
              </button>
              <button type="button" onClick={abrirAjusteStock}>
                Ajustar stock
              </button>
              <button
                className="sell-device"
                type="button"
                disabled={celular.estado === "Vendido"}
                onClick={() => abrirVista("venta")}
              >
                {celular.estado === "Vendido"
                  ? "Equipo vendido"
                  : "Vender equipo"}
              </button>
            </div>
            <dl className="inspection-grid">
              <div>
                <dt>Batería</dt>
                <dd>{celular.bateria}%</dd>
              </div>
              <div>
                <dt>Red</dt>
                <dd>{celular.red}</dd>
              </div>
              <div>
                <dt>Garantía</dt>
                <dd>{celular.garantia}</dd>
              </div>
              <div>
                <dt>Incluye</dt>
                <dd>{celular.accesorios}</dd>
              </div>
            </dl>
            <div className="repair-record">
              <h3>Historial de componentes</h3>
              {celular.componentes.map((dato) => (
                <p key={dato}>
                  <i aria-hidden="true" />
                  {dato}
                </p>
              ))}
            </div>
            <div className="notes-record">
              <label htmlFor={`notas-${celular.id}`}>Notas internas</label>
              <textarea
                id={`notas-${celular.id}`}
                value={notas[celular.id] ?? ""}
                onChange={(evento) =>
                  setNotas((actuales) => ({
                    ...actuales,
                    [celular.id]: evento.target.value,
                  }))
                }
              />
              <button
                type="button"
                onClick={() => void guardarNotas()}
              >
                Guardar notas
              </button>
            </div>
            <div className="private-record">
              <span>Dato privado</span>
              <b>IMEI {celular.imei}</b>
              <small>Visible solo para personal autorizado</small>
            </div>
          </aside>
        </div>
      </section>

      {vista && (
        <div
          className="device-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="detalle-celular-titulo"
          aria-describedby="detalle-celular-descripcion"
        >
          <button
            className="overlay-backdrop"
            type="button"
            onClick={cerrarVista}
            aria-label="Cerrar ventana"
          />
          <section
            className={`detail-drawer ${vista === "venta" ? "sale-drawer" : ""}`}
            ref={drawerRef}
          >
            <header>
              <div>
                <span>{celular.id}</span>
                <h2 id="detalle-celular-titulo">
                  {vista === "venta" ? "Registrar venta" : celular.modelo}
                </h2>
                <p id="detalle-celular-descripcion">
                  {vista === "venta"
                    ? `${celular.modelo} · ${celular.almacenamiento}`
                    : "Características del modelo y estado de esta unidad"}
                </p>
              </div>
              <button
                type="button"
                onClick={cerrarVista}
                aria-label="Cerrar panel"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </header>
            {vista === "ficha" ? (
              ficha
            ) : (
              <form className="sale-form" onSubmit={vender} noValidate>
                <div className="sale-summary">
                  <img src={celular.imagen} alt="" />
                  <div>
                    <b>{celular.modelo}</b>
                    <span>
                      {celular.almacenamiento} · {celular.color}
                    </span>
                    <strong>Bs {moneda.format(celular.precio)}</strong>
                  </div>
                </div>
                {Object.keys(erroresVenta).length > 0 && (
                  <p className="sale-form-error" role="alert">
                    Revisa los campos marcados para continuar.
                  </p>
                )}
                <label>
                  <span>Cliente</span>
                  <input
                    name="cliente"
                    placeholder="Nombre completo"
                    required
                    aria-invalid={Boolean(erroresVenta.cliente)}
                    aria-describedby={
                      erroresVenta.cliente ? "error-venta-cliente" : undefined
                    }
                    onChange={() => limpiarErrorVenta("cliente")}
                  />
                  {erroresVenta.cliente && (
                    <small
                      className="sale-field-error"
                      id="error-venta-cliente"
                    >
                      {erroresVenta.cliente}
                    </small>
                  )}
                </label>
                <label>
                  <span>Teléfono</span>
                  <input
                    name="telefono"
                    type="tel"
                    placeholder="Número de contacto"
                    required
                    aria-invalid={Boolean(erroresVenta.telefono)}
                    aria-describedby={
                      erroresVenta.telefono ? "error-venta-telefono" : undefined
                    }
                    onChange={() => limpiarErrorVenta("telefono")}
                  />
                  {erroresVenta.telefono && (
                    <small
                      className="sale-field-error"
                      id="error-venta-telefono"
                    >
                      {erroresVenta.telefono}
                    </small>
                  )}
                </label>
                <label>
                  <span>Precio final en Bs</span>
                  <input
                    name="precioVenta"
                    type="number"
                    min="0.01"
                    step="0.01"
                    defaultValue={celular.precio}
                    required
                    aria-invalid={Boolean(erroresVenta.precioVenta)}
                    aria-describedby={
                      erroresVenta.precioVenta
                        ? "error-venta-precio"
                        : undefined
                    }
                    onChange={() => limpiarErrorVenta("precioVenta")}
                  />
                  {erroresVenta.precioVenta && (
                    <small className="sale-field-error" id="error-venta-precio">
                      {erroresVenta.precioVenta}
                    </small>
                  )}
                </label>
                {erroresVenta.general && (
                  <p className="sale-field-error">{erroresVenta.general}</p>
                )}
                <CamposPagoVenta
                  error={erroresVenta.pago}
                  idError="error-venta-pago"
                  alCambiar={() => limpiarErrorVenta("pago")}
                />
                <label>
                  <span>Notas de la venta</span>
                  <textarea
                    name="notasVenta"
                    placeholder="Accesorios entregados, garantía u observaciones"
                  />
                </label>
                <label className="sale-check">
                  <input name="confirmacion" type="checkbox" required aria-invalid={Boolean(erroresVenta.confirmacion)} aria-describedby={erroresVenta.confirmacion ? "error-venta-confirmacion" : undefined} onChange={() => limpiarErrorVenta("confirmacion")} />
                  <span>
                    Confirmo que el IMEI y el estado del equipo fueron
                    verificados.
                  </span>
                </label>
                {erroresVenta.confirmacion && <small className="sale-field-error" id="error-venta-confirmacion">{erroresVenta.confirmacion}</small>}
                <button className="drawer-primary" type="submit" disabled={guardandoVenta}>
                  {guardandoVenta ? "Registrando venta…" : "Confirmar venta"}
                </button>
                <small>
                  La venta, el pago y la salida de inventario se guardarán juntos.
                </small>
              </form>
            )}
          </section>
        </div>
      )}

      {registrando && (
        <FormularioTaller
          titulo="Registrar celular"
          campos={camposCelular}
          alCerrar={cerrarRegistro}
          alGuardar={registrar}
          agrupar
          gestionarFoco
        />
      )}
      {editando && (
        <FormularioTaller
          titulo={`Editar ${celular.modelo}`}
          campos={camposEdicion}
          alCerrar={() => setEditando(false)}
          alGuardar={editarCelular}
          agrupar
          gestionarFoco
        />
      )}
      {ajustandoStock && (
        <FormularioTaller
          titulo="Cambiar estado del equipo"
          campos={camposStock}
          alCerrar={() => setAjustandoStock(false)}
          alGuardar={ajustarDisponibilidad}
          gestionarFoco
        />
      )}
      {comprobante && (
        <ComprobanteVenta comprobante={comprobante} alCerrar={() => setComprobante(null)} />
      )}
    </main>
  );
}
