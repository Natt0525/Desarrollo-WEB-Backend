import { useEffect, useMemo, useRef, useState } from "react";
import { NavegacionAdmin } from "../../compartido/NavegacionAdmin";
import type { ModuloAdmin } from "../../compartido/tipos";
import { modelosCelularReferencia } from "./datosClientes";
import { actualizarCliente, cambiarEstadoCliente, listarClientes, registrarCliente } from "./apiClientes";
import type { Cliente, DatosCliente } from "./modelo";
import "../../compartido/estilos/registros.css";

type Propiedades = {
  alCambiarModulo: (modulo: ModuloAdmin) => void;
  alSalir: () => void;
};

type Errores = Partial<
  Record<
    "nombre" | "direccion" | "telefono" | "modeloCelular" | "correo",
    string
  >
>;
type Filtro = "Activos" | "Inactivos" | "Todos";

export default function ClientesPanel({
  alCambiarModulo,
  alSalir,
}: Propiedades) {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [errorOperacion, setErrorOperacion] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("Activos");
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [editando, setEditando] = useState<Cliente | null>(null);
  const [errores, setErrores] = useState<Errores>({});
  const [aviso, setAviso] = useState("");
  const primerCampoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let vigente = true;
    listarClientes()
      .then((registros) => {
        if (vigente) setClientes(registros);
      })
      .catch((motivo) => {
        if (vigente) setErrorCarga(motivo instanceof Error ? motivo.message : "No se pudieron cargar los clientes.");
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => { vigente = false; };
  }, []);

  const filtrados = useMemo(() => {
    const termino = busqueda.trim().toLocaleLowerCase("es");
    return clientes.filter((cliente) => {
      const coincideEstado =
        filtro === "Todos" ||
        (filtro === "Activos" ? cliente.activo : !cliente.activo);
      const contenido =
        `${cliente.id} ${cliente.nombre} ${cliente.direccion} ${cliente.telefono} ${cliente.modeloCelular} ${cliente.correo}`.toLocaleLowerCase(
          "es",
        );
      return coincideEstado && (!termino || contenido.includes(termino));
    });
  }, [busqueda, clientes, filtro]);

  function cerrarFormulario() {
    setFormularioAbierto(false);
    setEditando(null);
    setErrores({});
    setErrorOperacion("");
  }

  useEffect(() => {
    if (!formularioAbierto) return;
    primerCampoRef.current?.focus();
    const cerrarConEscape = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") cerrarFormulario();
    };
    window.addEventListener("keydown", cerrarConEscape);
    return () => window.removeEventListener("keydown", cerrarConEscape);
  }, [formularioAbierto]);

  const abrirNuevo = () => {
    setEditando(null);
    setErrores({});
    setFormularioAbierto(true);
  };

  const abrirEdicion = (cliente: Cliente) => {
    setEditando(cliente);
    setErrores({});
    setFormularioAbierto(true);
  };

  const guardar = async (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const nombre = String(datos.get("nombre") ?? "").trim();
    const direccion = String(datos.get("direccion") ?? "").trim();
    const telefono = String(datos.get("telefono") ?? "").trim();
    const modeloCelular = String(datos.get("modeloCelular") ?? "").trim();
    const correo = String(datos.get("correo") ?? "").trim();
    const nuevosErrores: Errores = {};

    if (nombre.length < 3)
      nuevosErrores.nombre = "Escribe el nombre completo del cliente.";
    if (direccion && direccion.length < 5)
      nuevosErrores.direccion = "Escribe una dirección válida o deja el campo vacío.";
    if (!/^[+\d][\d\s-]{6,}$/.test(telefono))
      nuevosErrores.telefono =
        "Ingresa un número válido, por ejemplo 720 00000.";
    if (modeloCelular && modeloCelular.length < 2)
      nuevosErrores.modeloCelular =
        "Escribe un modelo válido, por ejemplo Samsung A24.";
    if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo))
      nuevosErrores.correo = "Revisa el correo, por ejemplo nombre@correo.com.";

    if (Object.keys(nuevosErrores).length) {
      setErrores(nuevosErrores);
      requestAnimationFrame(() =>
        evento.currentTarget
          .querySelector<HTMLElement>('[aria-invalid="true"]')
          ?.focus(),
      );
      return;
    }

    const payload: DatosCliente = { nombre, direccion, telefono, modeloCelular, correo };
    setGuardando(true);
    setErrorOperacion("");
    try {
      if (editando) {
        const actualizado = await actualizarCliente(editando.id, payload);
        setClientes((actuales) => actuales.map((cliente) => cliente.id === actualizado.id ? actualizado : cliente));
        setAviso(`Los datos de ${nombre} fueron actualizados en la base de datos.`);
      } else {
        const nuevo = await registrarCliente(payload);
        setClientes((actuales) => [nuevo, ...actuales]);
        setAviso(`${nombre} fue registrado en la base de datos.`);
      }
      cerrarFormulario();
    } catch (motivo) {
      setErrorOperacion(motivo instanceof Error ? motivo.message : "No se pudo guardar el cliente.");
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (cliente: Cliente) => {
    try {
      const actualizado = await cambiarEstadoCliente(cliente);
      setClientes((actuales) => actuales.map((item) => item.id === actualizado.id ? actualizado : item));
      setAviso(cliente.activo
        ? `${cliente.nombre} fue desactivado. Puedes recuperarlo desde Inactivos.`
        : `${cliente.nombre} fue reactivado.`);
    } catch (motivo) {
      setAviso(motivo instanceof Error ? motivo.message : "No se pudo cambiar el estado del cliente.");
    }
  };

  const activos = clientes.filter((cliente) => cliente.activo).length;

  if (cargando || errorCarga) {
    return (
      <main className="sales-shell clients-shell">
        <NavegacionAdmin activo="clientes" alCambiar={alCambiarModulo} alSalir={alSalir} iconosSvg />
        <section className="sales-workspace clients-workspace">
          <header className="sales-topbar clients-topbar"><div><h1>Clientes</h1><span>Datos persistentes de bdtecnico2</span></div><button className="exit-dashboard" type="button" onClick={alSalir}>Salir</button></header>
          <div className="clients-empty" role={errorCarga ? "alert" : "status"}>
            <b>{cargando ? "Cargando clientes…" : "No se pudo conectar con la API."}</b>
            {errorCarga && <><span>{errorCarga}</span><button type="button" onClick={() => window.location.reload()}>Reintentar</button></>}
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="sales-shell clients-shell">
      <NavegacionAdmin
        activo="clientes"
        alCambiar={alCambiarModulo}
        alSalir={alSalir}
        iconosSvg
      />

      <section className="sales-workspace clients-workspace">
        <header className="sales-topbar clients-topbar">
          <div>
            <h1>Clientes</h1>
            <span>{activos} clientes activos · datos persistentes</span>
          </div>
          <div className="sales-top-actions">
            <button type="button" onClick={abrirNuevo}>
              + Registrar cliente
            </button>
            <button className="exit-dashboard" type="button" onClick={alSalir}>
              Salir
            </button>
          </div>
        </header>

        <div className="inventory-toolbar clients-toolbar">
          <label className="inventory-search">
            <span>Buscar</span>
            <input
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
              placeholder="Nombre, dirección, número, modelo o correo"
            />
          </label>
          <div className="status-filters" aria-label="Filtrar clientes">
            {(["Activos", "Inactivos", "Todos"] as Filtro[]).map((opcion) => (
              <button
                className={filtro === opcion ? "active" : ""}
                aria-pressed={filtro === opcion}
                type="button"
                key={opcion}
                onClick={() => setFiltro(opcion)}
              >
                {opcion}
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

        <section
          className="clients-table-wrap"
          aria-labelledby="tabla-clientes-titulo"
        >
          <div className="clients-table-heading">
            <div>
              <h2 id="tabla-clientes-titulo">Listado de clientes</h2>
              <p>
                {filtrados.length}{" "}
                {filtrados.length === 1
                  ? "registro visible"
                  : "registros visibles"}
              </p>
            </div>
          </div>
          {filtrados.length ? (
            <table className="clients-table">
              <caption className="sr-only">
                Clientes registrados por nombre, dirección, teléfono, modelo
                de celular y correo
              </caption>
              <thead>
                <tr>
                  <th scope="col">Cliente</th>
                  <th scope="col">Dirección</th>
                  <th scope="col">Número</th>
                  <th scope="col">Modelo del celular</th>
                  <th scope="col">Correo</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((cliente) => (
                  <tr
                    key={cliente.id}
                    className={!cliente.activo ? "inactive" : ""}
                  >
                    <th scope="row" data-label="Cliente">
                      <div className="client-identity">
                        <span className="client-initials" aria-hidden="true">
                          {cliente.nombre
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((parte) => parte[0])
                            .join("")
                            .toUpperCase()}
                        </span>
                        <span>
                          <b>{cliente.nombre}</b>
                          <small>
                            {cliente.id} · desde {cliente.fechaRegistro}
                          </small>
                        </span>
                      </div>
                    </th>
                    <td data-label="Dirección">
                      {cliente.direccion || (
                        <span className="empty-value">No registrado</span>
                      )}
                    </td>
                    <td data-label="Número">
                      <a href={`tel:${cliente.telefono.replace(/\s/g, "")}`}>
                        {cliente.telefono}
                      </a>
                    </td>
                    <td data-label="Modelo del celular">
                      {cliente.modeloCelular || (
                        <span className="empty-value">No registrado</span>
                      )}
                    </td>
                    <td data-label="Correo">
                      {cliente.correo ? (
                        <a href={`mailto:${cliente.correo}`}>
                          {cliente.correo}
                        </a>
                      ) : (
                        <span className="empty-value">No registrado</span>
                      )}
                    </td>
                    <td data-label="Acciones">
                      <div className="client-actions">
                        <button
                          type="button"
                          onClick={() => abrirEdicion(cliente)}
                        >
                          Editar
                        </button>
                        <button
                          className="client-state-action"
                          type="button"
                          disabled={guardando}
                          onClick={() => cambiarEstado(cliente)}
                        >
                          {cliente.activo ? "Desactivar" : "Reactivar"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="clients-empty">
              <b>No hay clientes para mostrar.</b>
              <span>Prueba otra búsqueda o registra un cliente nuevo.</span>
              <button type="button" onClick={abrirNuevo}>
                Registrar cliente
              </button>
            </div>
          )}
        </section>
      </section>

      {formularioAbierto && (
        <div
          className="client-dialog-layer"
          role="dialog"
          aria-modal="true"
          aria-labelledby="client-dialog-title"
        >
          <button
            className="client-dialog-backdrop"
            type="button"
            onClick={cerrarFormulario}
            aria-label="Cerrar formulario"
          />
          <section className="client-dialog">
            <header>
              <div>
                <span>{editando ? editando.id : "Nuevo registro"}</span>
                <h2 id="client-dialog-title">
                  {editando ? "Editar cliente" : "Registrar cliente"}
                </h2>
                <p>
                  Datos básicos de contacto y modelo del celular. Por ahora no
                  se registran fotografías.
                </p>
              </div>
              <button
                type="button"
                onClick={cerrarFormulario}
                aria-label="Cerrar formulario"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </header>
            <form onSubmit={guardar} noValidate>
              {errorOperacion && <p className="client-form-alert" role="alert">{errorOperacion}</p>}
              {Object.keys(errores).length > 0 && (
                <p className="client-form-alert" role="alert">
                  Revisa los campos marcados para guardar.
                </p>
              )}
              <label>
                <span>Nombre completo *</span>
                <input
                  ref={primerCampoRef}
                  name="nombre"
                  autoComplete="name"
                  defaultValue={editando?.nombre}
                  aria-invalid={Boolean(errores.nombre)}
                  aria-describedby={
                    errores.nombre ? "client-name-error" : undefined
                  }
                />
                {errores.nombre && (
                  <small id="client-name-error">{errores.nombre}</small>
                )}
              </label>
              <label>
                <span>Dirección</span>
                <input
                  name="direccion"
                  autoComplete="street-address"
                  defaultValue={editando?.direccion}
                  placeholder="Opcional"
                  aria-invalid={Boolean(errores.direccion)}
                  aria-describedby={
                    errores.direccion ? "client-address-error" : undefined
                  }
                />
                {errores.direccion && (
                  <small id="client-address-error">{errores.direccion}</small>
                )}
              </label>
              <label>
                <span>Número de teléfono *</span>
                <input
                  name="telefono"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  defaultValue={editando?.telefono}
                  placeholder="720 00000"
                  aria-invalid={Boolean(errores.telefono)}
                  aria-describedby={
                    errores.telefono ? "client-phone-error" : undefined
                  }
                />
                {errores.telefono && (
                  <small id="client-phone-error">{errores.telefono}</small>
                )}
              </label>
              <label>
                <span>Modelo del celular</span>
                <input
                  name="modeloCelular"
                  list="client-phone-models"
                  defaultValue={editando?.modeloCelular}
                  placeholder="Escribe o elige un modelo"
                  aria-invalid={Boolean(errores.modeloCelular)}
                  aria-describedby={
                    errores.modeloCelular
                      ? "client-model-error"
                      : "client-model-help"
                  }
                />
                <datalist id="client-phone-models">
                  {modelosCelularReferencia.map((modelo) => (
                    <option value={modelo} key={modelo} />
                  ))}
                </datalist>
                {errores.modeloCelular ? (
                  <small id="client-model-error">{errores.modeloCelular}</small>
                ) : (
                  <p className="client-field-help" id="client-model-help">
                    Modelos de referencia; también puedes escribir uno
                    diferente.
                  </p>
                )}
              </label>
              <label>
                <span>Correo electrónico</span>
                <input
                  name="correo"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  defaultValue={editando?.correo}
                  placeholder="Opcional"
                  aria-invalid={Boolean(errores.correo)}
                  aria-describedby={
                    errores.correo ? "client-email-error" : undefined
                  }
                />
                {errores.correo && (
                  <small id="client-email-error">{errores.correo}</small>
                )}
              </label>
              <div className="client-form-actions">
                <button type="button" onClick={cerrarFormulario}>
                  Cancelar
                </button>
                <button type="submit" disabled={guardando}>
                  {guardando ? "Guardando…" : editando ? "Guardar cambios" : "Guardar cliente"}
                </button>
              </div>
              <p className="client-form-note">
                El registro se guardará en la base de datos.
              </p>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
