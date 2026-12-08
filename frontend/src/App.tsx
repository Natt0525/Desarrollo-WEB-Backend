import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import PaginaInicio from "./features/public/inicio/PaginaInicio";
import "./styles/site.css";
import { obtenerTokenSesion, type UsuarioSesion } from "./features/admin/compartido/api";
import { salir, verificarSesion } from "./features/admin/acceso/apiAutenticacion";

const AccesoAdmin = lazy(() => import("./features/admin/acceso/AccesoAdmin"));
const PanelAdmin = lazy(() => import("./features/admin/PanelAdmin"));
const CatalogoCelulares = lazy(
  () => import("./features/public/celulares/CatalogoCelulares"),
);
const CatalogoPantallas = lazy(
  () => import("./features/public/pantallas/CatalogoPantallas"),
);

function limpiarRuta(ruta: string) {
  if (window.location.hash === ruta) {
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}`,
    );
  }
}

function App() {
  const [accesoAbierto, setAccesoAbierto] = useState(
    () => window.location.hash === "#administracion" || window.location.hash === "#inventario",
  );
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [verificandoSesion, setVerificandoSesion] = useState(() => Boolean(obtenerTokenSesion()));
  const [catalogoAbierto, setCatalogoAbierto] = useState(
    () => window.location.hash === "#celulares-disponibles",
  );
  const [pantallasAbiertas, setPantallasAbiertas] = useState(
    () => window.location.hash === "#pantallas-disponibles",
  );

  useEffect(() => {
    const actualizarVistaPublica = () => {
      setCatalogoAbierto(window.location.hash === "#celulares-disponibles");
      setPantallasAbiertas(window.location.hash === "#pantallas-disponibles");
    };
    window.addEventListener("hashchange", actualizarVistaPublica);
    return () =>
      window.removeEventListener("hashchange", actualizarVistaPublica);
  }, []);

  useEffect(() => {
    if (!obtenerTokenSesion()) return;
    void verificarSesion().then((respuesta) => {
      setUsuario(respuesta.usuario);
      if (window.location.hash === "#inventario") {
        setPanelAbierto(true);
        setAccesoAbierto(false);
      }
    }).catch(() => {
      setPanelAbierto(false);
      setAccesoAbierto(window.location.hash === "#inventario");
    }).finally(() => setVerificandoSesion(false));
  }, []);

  const abrirAcceso = useCallback(() => {
    setAccesoAbierto(true);
    window.history.replaceState(null, "", "#administracion");
  }, []);

  const cerrarAcceso = useCallback(() => {
    setAccesoAbierto(false);
    limpiarRuta("#administracion");
  }, []);

  const abrirPanel = useCallback((usuarioAutenticado: UsuarioSesion) => {
    setUsuario(usuarioAutenticado);
    setAccesoAbierto(false);
    setPanelAbierto(true);
    window.history.replaceState(null, "", "#inventario");
  }, []);

  const cerrarPanel = useCallback(() => {
    void salir();
    setUsuario(null);
    setPanelAbierto(false);
    limpiarRuta("#inventario");
  }, []);

  if (verificandoSesion) {
    return <div className="admin-loading" role="status">Verificando sesión administrativa…</div>;
  }

  if (panelAbierto && usuario) {
    return (
      <Suspense
        fallback={
          <div className="admin-loading" role="status">
            Cargando panel administrativo…
          </div>
        }
      >
        <PanelAdmin alSalir={cerrarPanel} />
      </Suspense>
    );
  }

  if (catalogoAbierto) {
    return (
      <Suspense
        fallback={
          <div className="admin-loading" role="status">
            Cargando celulares disponibles…
          </div>
        }
      >
        <CatalogoCelulares />
      </Suspense>
    );
  }

  if (pantallasAbiertas) {
    return (
      <Suspense
        fallback={
          <div className="admin-loading" role="status">
            Cargando pantallas disponibles.
          </div>
        }
      >
        <CatalogoPantallas />
      </Suspense>
    );
  }

  return (
    <>
      <PaginaInicio alAbrirAdmin={abrirAcceso} />
      {accesoAbierto && (
        <Suspense
          fallback={
            <div className="admin-loading" role="status">
              Preparando acceso administrativo…
            </div>
          }
        >
          <AccesoAdmin
            abierto
            alCerrar={cerrarAcceso}
            alIngresar={abrirPanel}
          />
        </Suspense>
      )}
    </>
  );
}

export default App;
