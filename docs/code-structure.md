# Estructura del código

El proyecto separa la documentación, las referencias visuales, el frontend y el backend en directorios independientes.

## Frontend

`frontend/src/App.tsx` controla el cambio entre la portada pública, los catálogos públicos de celulares y pantallas, el acceso administrativo y el espacio de trabajo privado. Las vistas secundarias se cargan de forma diferida.

- `assets/`: imágenes utilizadas por la interfaz, agrupadas por finalidad.
- `features/public/inicio/`: portada pública, contenido editorial y anatomía fotográfica.
- `features/public/celulares/`: catálogo público, datos publicados y estilos exclusivos de los celulares de medio uso.
- `features/public/pantallas/`: catálogo público, datos publicados y estilos exclusivos de las pantallas de repuesto.
- `features/admin/acceso/`: acceso administrativo demostrativo.
- `features/admin/modulos/`: dominios administrativos agrupados en Celulares, Pantallas, Clientes, Técnicos y Ganancias.
- `features/admin/modulos/celulares/`: tipos, datos iniciales, campos y panel de celulares.
- `features/admin/modulos/pantallas/`: tipos, datos iniciales, campos, estilos y panel de pantallas.
- `features/admin/modulos/clientes/`: tipos, cliente de API, referencias de modelos y panel persistente de clientes.
- `features/admin/modulos/tecnicos/`: tipos, cliente de API y panel persistente de técnicos.
- `features/admin/modulos/ganancias/`: planillas diarias, datos, tipos y estilos de ganancias.
- `features/admin/compartido/`: navegación, formulario, formatos, cliente HTTP y estado temporal para los módulos aún no conectados.
- `features/admin/compartido/estilos/`: estilos utilizados por varios módulos administrativos.
- `features/shared/phone-explorer/`: motor visual 3D aislado, sin reglas del negocio.
- `styles/site.css`: punto de entrada que carga los estilos públicos en un orden estable.
- `styles/public/`: estilos de la portada separados por responsabilidad: navegación, acceso, hero, secciones, responsive, movimiento y accesibilidad.
- `index.css`: variables, tipografías y reglas base del documento.

`features/admin/PanelAdmin.tsx` solo decide qué módulo mostrar. Cada módulo conserva sus tipos, datos de demostración, interfaz y estilos exclusivos en archivos independientes. Cada carpeta expone su entrada mediante `index.ts`. Los componentes compartidos no conocen los detalles de cada dominio.

El mapa completo de carpetas, dependencias y rutas de cambio está en `docs/project-map.md`.

### Dónde realizar cada cambio

| Necesidad | Archivo o carpeta |
| --- | --- |
| Cambiar el contenido de la portada | `features/public/inicio/contenidoInicio.ts` |
| Cambiar la composición de la portada | `features/public/inicio/PaginaInicio.tsx` |
| Cambiar la apariencia de la portada | `styles/public/` |
| Cambiar el orden de carga de los estilos públicos | `styles/site.css` |
| Cambiar las etapas fotográficas | `features/public/inicio/AnatomiaReparacion.tsx` |
| Cambiar los equipos del catálogo público | `features/public/celulares/datosCelularesPublicos.ts` |
| Cambiar la composición o los textos del catálogo | `features/public/celulares/CatalogoCelulares.tsx` |
| Cambiar la apariencia del catálogo | `features/public/celulares/catalogoCelulares.css` |
| Cambiar las pantallas del catálogo público | `features/public/pantallas/datosPantallasPublicas.ts` |
| Cambiar la composición o búsqueda de pantallas | `features/public/pantallas/CatalogoPantallas.tsx` |
| Cambiar la apariencia del catálogo de pantallas | `features/public/pantallas/catalogoPantallas.css` |
| Añadir un módulo administrativo | `features/admin/PanelAdmin.tsx`, `features/admin/compartido/` y `features/admin/modulos/` |
| Cambiar datos iniciales de celulares | `features/admin/modulos/celulares/datosCelulares.ts` |
| Cambiar campos del formulario de celulares | `features/admin/modulos/celulares/camposCelular.ts` |
| Cambiar reglas o interfaz de celulares | `features/admin/modulos/celulares/CelularesPanel.tsx` |
| Cambiar datos iniciales de pantallas | `features/admin/modulos/pantallas/datosPantallas.ts` |
| Cambiar campos del formulario de pantallas | `features/admin/modulos/pantallas/camposPantalla.ts` |
| Cambiar reglas o interfaz de pantallas | `features/admin/modulos/pantallas/PantallasPanel.tsx` |
| Cambiar clientes, técnicos o ganancias | `features/admin/modulos/<modulo>/` |
| Cambiar moneda, códigos, teléfono o imágenes | `features/admin/compartido/formatos.ts` |
| Cambiar la URL o el manejo general de la API | `features/admin/compartido/api.ts` y `.env` |
| Conectar un módulo todavía temporal | Su carpeta en `features/admin/modulos/`; `estadoTemporal.ts` se mantiene para Ganancias hasta reemplazarlo por su API |
| Cambiar apariencia compartida del panel | `features/admin/compartido/estilos/` |

## Backend

`backend/src/` organiza la configuración y conexión en `config/` y `database/`. Los dominios persistentes implementados viven en `clientes/`, `tecnicos/`, `celulares/` y `pantallas/`, con entidades, esquemas de validación, servicios, controladores y módulos. El esquema aplicado actual se conserva en `backend/database/migrations/` y la versión nueva en español en `backend/database/migrations-es/`; los demás dominios siguen pendientes.

## Convenciones

- Los nombres de carpetas y de la lógica del negocio están en español.
- Los nombres técnicos de librerías externas y las clases CSS heredadas pueden permanecer en inglés para evitar romper sus contratos.
- Un recurso reutilizado por áreas públicas y privadas pertenece a `features/shared/`.
- Los datos editoriales se mantienen fuera de los componentes cuando pueden declararse como configuración.
- Los módulos administrativos comparten únicamente navegación, formularios, formatos y el almacén temporal ubicados en `features/admin/compartido/`.
- Los archivos `datos*.ts` contienen demostraciones reemplazables por la API; los archivos `modelo.ts` contienen los tipos del dominio.
- Cada módulo administrativo expone una entrada estable mediante `index.ts`.
- Las imágenes de `assets/` y las referencias de `references/` no deben eliminarse durante refactorizaciones estructurales.
