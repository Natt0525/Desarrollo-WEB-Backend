# Mapa del proyecto

## Bitácora administrativa

- Endpoint: `GET /bitacora-accesos`, en `backend/src/autenticacion/bitacora-accesos.controller.ts`.
- Consulta y paginación: `backend/src/autenticacion/autenticacion.service.ts`.
- Pantalla: `frontend/src/features/admin/modulos/bitacora/`.
- Acceso: permiso `administracion.gestionar`; no es una vista pública.
- Navegación: noveno módulo del panel, compartido mediante `permisosModulos.ts` y `NavegacionAdmin.tsx`.

## Acceso administrativo

- Backend: `backend/src/autenticacion/`
- Migración: `backend/database/migrations-es/004_autenticacion_sesiones.sql`
- Roles operativos: `backend/database/migrations-es/005_roles_editor_redactor.sql`
- Pantalla: `frontend/src/features/admin/acceso/AccesoAdmin.tsx`
- Cliente: `frontend/src/features/admin/acceso/apiAutenticacion.ts`
- Sesión compartida: `frontend/src/features/admin/compartido/api.ts`
- Auditoría: `docs/auditoria-seguridad-2026-12-08.md`

Este documento indica dónde está cada parte del sistema, cómo se relacionan los módulos y qué archivos deben modificarse para cada tipo de cambio.

Para una explicación introductoria con ejemplos de colores, botones y guardado de datos, consulte `docs/guia-mantenimiento.pdf`. Para mantener la portada y los catálogos públicos, consulte `docs/guia-parte-publica.pdf`. Ambas guías conservan su fuente editable HTML en `docs/`.

## Vista general

```text
proyectos celus/
├── frontend/                 Aplicación React/Vite
│   ├── src/assets/           Imágenes que usa la aplicación
│   ├── src/features/         Funcionalidad organizada por área
│   ├── src/styles/           Estilos generales del sitio público
│   ├── design-previews/      Capturas de validación visual
│   └── scripts/              Utilidades de revisión visual
├── backend/                  API NestJS con conexión y dominios persistentes iniciales
├── docs/                     Requisitos, decisiones, mapa y progreso
├── references/               Fuentes y referencias; no son código productivo
└── AGENTS.md                 Reglas obligatorias para trabajar en el proyecto
```

## Recorrido de la aplicación

```text
frontend/src/main.tsx
└── App.tsx
    ├── Sitio público
    │   ├── public/inicio
    │   ├── public/celulares
    │   └── public/pantallas
    └── Administración
        ├── admin/acceso
        └── admin/PanelAdmin.tsx
            ├── modulos/celulares
            ├── modulos/pantallas
            ├── modulos/clientes
            ├── modulos/tecnicos
            ├── modulos/ganancias
            ├── modulos/reportes
            └── modulos/usuarios
```

`App.tsx` decide qué área principal está visible. `PanelAdmin.tsx` decide qué módulo administrativo está activo. La navegación es compartida y los cinco módulos administrativos consumen la API.

## Mapa del frontend

```text
frontend/src/
├── App.tsx
├── main.tsx
├── index.css
├── assets/
│   ├── anatomy/              Fotografías del proceso de reparación
│   ├── editorial/            Imágenes de portada y contenido público
│   ├── phones/               Fotografías de celulares
│   └── screens/              Fotografías de pantallas
├── styles/
│   ├── site.css              Entrada ordenada de los estilos públicos
│   └── public/
│       ├── 01-navigation.css Cabecera y navegación
│       ├── 02-access.css     Entrada administrativa
│       ├── 03-hero-anatomy.css Portada y anatomía
│       ├── 04-sections.css   Proceso, servicios y contacto
│       ├── 05-responsive.css Adaptaciones por tamaño
│       ├── 06-motion.css     Movimiento reducido
│       └── 07-accessibility.css Legibilidad y controles
└── features/
    ├── public/
    │   ├── inicio/            Portada y anatomía fotográfica
    │   ├── celulares/         Catálogo público de celulares
    │   └── pantallas/         Catálogo público de pantallas
    ├── shared/
    │   └── phone-explorer/    Visualización 3D reutilizable
    └── admin/
        ├── PanelAdmin.tsx     Selector del módulo administrativo
        ├── acceso/            Autenticación y recuperación
        ├── compartido/        Infraestructura común del panel
        │   ├── NavegacionAdmin.tsx
        │   ├── FormularioTaller.tsx
        │   ├── estadoTemporal.ts
        │   ├── formatos.ts
        │   ├── tipos.ts
        │   └── estilos/
        │       ├── panel-admin.css
        │       ├── formulario.css
        │       └── registros.css
        └── modulos/
            ├── celulares/
            ├── pantallas/
            ├── clientes/
            ├── tecnicos/
            ├── ganancias/
            ├── reportes/
            └── usuarios/
```

## Qué contiene un módulo administrativo

Cada carpeta de `frontend/src/features/admin/modulos/` representa un dominio. Los nombres de archivo tienen una función estable:

| Archivo | Responsabilidad |
| --- | --- |
| `index.ts` | Entrada pública del módulo. Permite importarlo sin conocer sus archivos internos. |
| `*Panel.tsx` | Interfaz, interacción, validaciones y acciones del módulo. |
| `modelo.ts` | Tipos TypeScript y valores permitidos del dominio. |
| `datos*.ts` | Datos temporales de demostración; después serán reemplazados por la API. |
| `campos*.ts` | Configuración de formularios extensos, cuando el módulo la necesita. |
| `*.css` | Estilos exclusivos del módulo. Los estilos reutilizados pertenecen a `compartido/estilos/`. |

## Módulos administrativos

### Celulares

Ruta: `frontend/src/features/admin/modulos/celulares/`

| Necesidad | Archivo |
| --- | --- |
| Cambiar la pantalla, búsqueda, venta o edición | `CelularesPanel.tsx` |
| Cambiar campos del formulario | `camposCelular.ts` |
| Cambiar el tipo de un celular | `modelo.ts` |
| Cambiar equipos iniciales | `datosCelulares.ts` |
| Cambiar estilos generales del inventario | `../../compartido/estilos/panel-admin.css` |

### Pantallas

Ruta: `frontend/src/features/admin/modulos/pantallas/`

| Necesidad | Archivo |
| --- | --- |
| Cambiar la pantalla, búsqueda, stock o venta | `PantallasPanel.tsx` |
| Cambiar campos del formulario | `camposPantalla.ts` |
| Cambiar tecnologías o tipos | `modelo.ts` |
| Cambiar referencias iniciales | `datosPantallas.ts` |
| Cambiar solo la apariencia de Pantallas | `pantallas.css` |

### Clientes

Ruta: `frontend/src/features/admin/modulos/clientes/`

| Necesidad | Archivo |
| --- | --- |
| Cambiar tabla, formulario, búsqueda o validación | `ClientesPanel.tsx` |
| Cambiar los datos guardados de un cliente | `modelo.ts` |
| Cambiar clientes o modelos de referencia | `datosClientes.ts` |
| Cambiar estilos compartidos con Técnicos | `../../compartido/estilos/registros.css` |

Clientes mantiene nombre, dirección opcional, teléfono, modelo del celular y correo. Las fotografías todavía no forman parte de este módulo.

### Técnicos

Ruta: `frontend/src/features/admin/modulos/tecnicos/`

| Necesidad | Archivo |
| --- | --- |
| Cambiar tabla, formulario o baja lógica | `TecnicosPanel.tsx` |
| Cambiar especialidades o estructura | `modelo.ts` |
| Cambiar técnicos iniciales | `datosTecnicos.ts` |
| Cambiar estilos compartidos con Clientes | `../../compartido/estilos/registros.css` |

### Órdenes

Ruta frontend: `frontend/src/features/admin/modulos/ordenes/`. Ruta backend: `backend/src/ordenes/`.

- Gestiona recepción, búsqueda y seguimiento mediante el permiso `ordenes.gestionar`.
- Usa las entidades compartidas de órdenes, trabajos y pagos que también alimentan Ganancias y Reportes.
- Conserva presupuestos por versión y respuestas del cliente; las fotografías privadas se sirven desde endpoints autenticados.
- No usa `estadoTemporal.ts` ni acceso directo a la base de datos desde el frontend.

### Ganancias

Ruta: `frontend/src/features/admin/modulos/ganancias/`

| Necesidad | Archivo |
| --- | --- |
| Cambiar planillas, selector de mes o formulario | `GananciasPanel.tsx` |
| Cambiar la estructura de un trabajo diario | `modelo.ts` |
| Cambiar la integración persistente | `apiGanancias.ts` |
| Cambiar la apariencia propia del módulo | `ganancias.css` |

Ganancias depende de otros dos dominios:

```text
Ganancias
├── Técnicos: permite asignar únicamente técnicos activos
└── Clientes: permite seleccionar únicamente clientes activos con celular registrado
```

La relación se conserva por `tecnicoCodigo` y `clienteId`. No se deben duplicar nombres de técnicos ni modelos de celulares dentro del formulario de Ganancias.

### Reportes

Ruta frontend: `frontend/src/features/admin/modulos/reportes/`

| Cambio | Archivo |
| --- | --- |
| Cambiar indicadores, gráfico o tabla | `ReportesPanel.tsx` |
| Cambiar contratos de datos | `modelo.ts` |
| Cambiar la integración con resumen y PDF | `apiReportes.ts` |
| Cambiar el diseño adaptable | `reportes.css` |

El cálculo y la generación PDF viven en `backend/src/reportes/`. No se deben recalcular totales de negocio de forma independiente en el frontend.

### Usuarios

Ruta frontend: `frontend/src/features/admin/modulos/usuarios/`

- Solo una sesión con `administracion.gestionar` puede abrir el módulo o consumir sus endpoints.
- Crea cuentas con rol Propietario, Editor, Redactor o Técnico y muestra el alcance de cada rol antes de guardar.
- Permite buscar, filtrar, desactivar y reactivar cuentas. La sesión actual no puede desactivarse a sí misma.
- Editor gestiona clientes, inventario y ventas, y consulta reportes; Redactor gestiona clientes y consulta reportes.
- La navegación oculta módulos sin permiso y abre el primer módulo permitido para cada sesión.

## Infraestructura administrativa compartida

Ruta: `frontend/src/features/admin/compartido/`

| Archivo | Cuándo modificarlo |
| --- | --- |
| `NavegacionAdmin.tsx` | Añadir, quitar o renombrar opciones del menú administrativo. |
| `CampoContrasenaNueva.tsx` y `fortalezaContrasena.ts` | Campo de contraseña nueva e indicador accesible compartidos por Acceso y Usuarios; criterios alineados con el backend. |
| `tipos.ts` | Añadir el identificador TypeScript de un módulo o cambiar tipos comunes. |
| `api.ts` | Cambiar la URL base o el manejo común de errores HTTP. |
| `estadoTemporal.ts` | Cambiar el estado durante la sesión de los módulos todavía no conectados. |
| `FormularioTaller.tsx` | Cambiar el formulario reutilizado por Celulares y Pantallas. |
| `formatos.ts` | Cambiar moneda, códigos, lectura de archivos o formatos reutilizados. |
| `apiVentas.ts` | Cambiar el contrato compartido para registrar ventas y leer comprobantes. |
| `CamposPagoVenta.tsx` | Cambiar pagos únicos o mixtos en Celulares y Pantallas. |
| `ComprobanteVenta.tsx` | Cambiar la vista o impresión del comprobante. |
| `estilos/ventas.css` | Cambiar la presentación compartida de pagos y comprobantes. |
| `estilos/panel-admin.css` | Cambiar el armazón general, navegación, inventarios y paneles. |
| `estilos/formulario.css` | Cambiar el formulario reutilizable del taller. |
| `estilos/registros.css` | Cambiar la apariencia base de Clientes, Técnicos y Ganancias. |

## Área pública

| Necesidad | Ruta |
| --- | --- |
| Textos y tarjetas de la portada | `frontend/src/features/public/inicio/contenidoInicio.ts` |
| Composición de la portada | `frontend/src/features/public/inicio/PaginaInicio.tsx` |
| Apariencia de la portada | `frontend/src/styles/public/` |
| Orden de carga del CSS público | `frontend/src/styles/site.css` |
| Anatomía fotográfica | `frontend/src/features/public/inicio/AnatomiaReparacion.tsx` |
| API del catálogo público de celulares | `frontend/src/features/public/celulares/apiCatalogoCelulares.ts` |
| Interfaz del catálogo público de celulares | `frontend/src/features/public/celulares/CatalogoCelulares.tsx` |
| API del catálogo público de pantallas | `frontend/src/features/public/pantallas/apiCatalogoPantallas.ts` |
| Interfaz del catálogo público de pantallas | `frontend/src/features/public/pantallas/CatalogoPantallas.tsx` |

## Dónde realizar cambios frecuentes

| Quiero… | Debo modificar… |
| --- | --- |
| Añadir un módulo al panel | `admin/compartido/tipos.ts`, `admin/compartido/NavegacionAdmin.tsx`, `admin/PanelAdmin.tsx` y una carpeta nueva en `admin/modulos/`. |
| Añadir un dato a Clientes | `clientes/modelo.ts`, `clientes/ClientesPanel.tsx` y `clientes/datosClientes.ts`. |
| Añadir una especialidad técnica | `tecnicos/modelo.ts`. |
| Cambiar cómo se calcula la ganancia | `ganancias/GananciasPanel.tsx`. |
| Permitir otro origen de celulares en Ganancias | La selección y validación de `ganancias/GananciasPanel.tsx`; actualmente la fuente autorizada es Clientes. |
| Cambiar los ocho módulos del menú móvil | `admin/compartido/permisosModulos.ts`, `NavegacionAdmin.tsx` y la regla móvil compartida de `estilos/panel-admin.css`. |
| Conectar otro módulo al backend | Crear su adaptador de API y sustituir `useEstadoTemporal` y `datos*.ts`. |
| Añadir fotografías a Clientes | Ampliar `clientes/modelo.ts`, el formulario de `ClientesPanel.tsx` y definir almacenamiento en backend antes de persistir archivos. |
| Cambiar una imagen pública | Reemplazar o añadir el recurso en `frontend/src/assets/` y actualizar el archivo de datos que lo importa. |
| Cambiar requisitos confirmados | `docs/requirements.md`; después actualizar implementación, pruebas y progreso. |

## Backend

`backend/src/` contiene la conexión y los dominios persistentes:

```text
backend/src/
├── config/                   Configuración de entorno y TypeORM
├── database/                 Comprobación de salud de la conexión
├── clientes/                 Entidad, validación, servicio y endpoints
├── tecnicos/                 Entidad, validación, servicio y endpoints
├── celulares/                Inventario, revisiones y endpoints
├── pantallas/                Inventario, proveedores, compatibilidades y endpoints
├── ventas/                   Ventas, pagos, movimientos y comprobantes
├── main.ts
└── app.module.ts
```

La persistencia de autenticación, Usuarios, Clientes, Técnicos, Celulares, Pantallas, Ganancias, Ventas, Reportes y catálogos públicos ya está implementada. Swagger está disponible en `/documentacion` fuera de producción o cuando `API_DOCS_ENABLED=true`. El flujo completo de presupuestos continúa pendiente. El frontend no debe conectarse directamente a MySQL.

## Documentación

| Documento | Contenido |
| --- | --- |
| `requirements.md` | Requisitos confirmados. |
| `project-map.md` | Este mapa de carpetas, módulos y cambios. |
| `code-structure.md` | Convenciones técnicas de organización. |
| `frontend-administration.md` | Funcionamiento actual del panel. |
| `test-scenarios.md` | Escenarios manuales que deben comprobarse. |
| `progress.md` | Avance implementado y próximos pasos. |
| `implementation-plan.md` | Etapas del proyecto. |
| `acceptance-criteria.md` | Criterios generales de aceptación. |

## Reglas para mantener el orden

1. Una regla exclusiva de un dominio permanece dentro de su módulo.
2. Solo se mueve a `compartido/` algo utilizado por dos o más módulos.
3. Los componentes no deben contener listas extensas de datos de demostración; esas listas pertenecen a `datos*.ts`.
4. Los tipos del negocio pertenecen a `modelo.ts`.
5. Los módulos se importan desde su `index.ts` cuando se usan fuera de su carpeta.
6. No se guardan credenciales, rutas locales ni valores de entorno en el código.
7. Las imágenes existentes no se eliminan durante una reorganización.

## Validación después de cambios

Frontend, desde `frontend/`:

```powershell
npm.cmd run dev
npm.cmd run build
npm.cmd run lint
```

Backend, desde `backend/`:

```powershell
npm.cmd run start:dev
npm.cmd run build
npm.cmd run lint
npm.cmd run test
```
