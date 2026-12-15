import { useState } from 'react'
import CelularesPanel from './modulos/celulares'
import PantallasPanel from './modulos/pantallas'
import ClientesPanel from './modulos/clientes'
import TecnicosPanel from './modulos/tecnicos'
import GananciasPanel from './modulos/ganancias'
import ReportesPanel from './modulos/reportes'
import UsuariosPanel from './modulos/usuarios'
import BitacoraPanel from './modulos/bitacora'
import MisTrabajosPanel from './modulos/mis-trabajos'
import { obtenerModulosPermitidos } from './compartido/permisosModulos'
import type { ModuloAdmin } from './compartido/tipos'

type Propiedades = { alSalir: () => void }

export default function PanelAdmin({ alSalir }: Propiedades) {
  const [modulo, setModulo] = useState<ModuloAdmin>(() => obtenerModulosPermitidos()[0] ?? 'celulares')

  if (modulo === 'pantallas') {
    return <PantallasPanel alCambiarModulo={setModulo} alSalir={alSalir} />
  }

  if (modulo === 'clientes') {
    return <ClientesPanel alCambiarModulo={setModulo} alSalir={alSalir} />
  }

  if (modulo === 'tecnicos') {
    return <TecnicosPanel alCambiarModulo={setModulo} alSalir={alSalir} />
  }

  if (modulo === 'mis-trabajos') {
    return <MisTrabajosPanel alCambiarModulo={setModulo} alSalir={alSalir} />
  }

  if (modulo === 'ganancias') {
    return <GananciasPanel alCambiarModulo={setModulo} alSalir={alSalir} />
  }

  if (modulo === 'reportes') {
    return <ReportesPanel alCambiarModulo={setModulo} alSalir={alSalir} />
  }

  if (modulo === 'usuarios') {
    return <UsuariosPanel alCambiarModulo={setModulo} alSalir={alSalir} />
  }

  if (modulo === 'bitacora') {
    return <BitacoraPanel alCambiarModulo={setModulo} alSalir={alSalir} />
  }

  return <CelularesPanel alCambiarModulo={setModulo} alSalir={alSalir} />
}
