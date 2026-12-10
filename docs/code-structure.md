# Estructura del código

## Autenticación

- `backend/src/autenticacion/`: usuarios, contraseñas, sesiones, CAPTCHA, recuperación, entrega de códigos por correo, permisos y consulta administrativa de bitácora.
- `backend/src/reportes/`: resumen mensual persistente y generación del reporte PDF.
- `backend/database/migrations-es/004_autenticacion_sesiones.sql`: sesiones y desafíos CAPTCHA.
- `backend/database/migrations-es/005_roles_editor_redactor.sql`: roles operativos y sus permisos limitados.
- `frontend/src/features/admin/acceso/`: ingreso, configuración inicial y recuperación.
- `frontend/src/features/admin/compartido/api.ts`: sesión compartida y token administrativo.

El proyecto separa la documentación, las referencias visuales, el frontend y el backend en directorios independientes.

## Frontend

H-05 añade `backend/src/autenticacion/bitacora-accesos.controller.ts` para la consulta protegida y `frontend/src/features/admin/modulos/bitacora/` para su cliente HTTP, tipos, interfaz y estilos. La bitácora es de solo lectura y reutiliza la navegación y los estilos administrativos compartidos.

`frontend/src/App.tsx` controla el cambio entre la portada pública, los catálogos públicos de celulares y pantallas, el acceso administrativo y el espacio de trabajo privado. Las vistas secundarias se cargan de forma diferida.

- `assets/`: imágenes utilizadas por la interfaz, agrupadas por finalidad.
- `features/public/inicio/`: portada pública, contenido editorial y anatomía fotográfica.
- `features/public/celulares/`: catálogo público, adaptador de API y estilos exclusivos de los celulares de medio uso.
- `features/public/pantallas/`: catálogo público, adaptador de API y estilos exclusivos de las pantallas de repuesto.
- `features/admin/acceso/`: autenticación, configuración inicial y recuperación de contraseña.
- `features/admin/modulos/`: dominios administrativos agrupados en Celulares, Pantallas, Clientes, Órdenes, Técnicos, Ganancias, Reportes, Usuarios y Bitácora.
- `features/admin/modulos/celulares/`: tipos, datos iniciales, campos y panel de celulares.
- `features/admin/modulos/pantallas/`: tipos, datos iniciales, campos, estilos y panel de pantallas.
- `features/admin/modulos/clientes/`: tipos, cliente de API, referencias de modelos y panel persistente de clientes.
- `features/admin/modulos/tecnicos/`: tipos, cliente de API y panel persistente de técnicos.
- `features/admin/modulos/ganancias/`: planillas diarias, adaptador de API, tipos y estilos de ganancias.
- `features/admin/modulos/reportes/`: indicadores mensuales, gráfico SVG accesible, tabla diaria y descarga PDF.
- `features/admin/modulos/usuarios/`: creación, búsqueda y activación de cuentas con roles y permisos persistentes.
- `features/admin/modulos/bitacora/`: consulta filtrable y paginada de los eventos de acceso.
- `features/admin/compartido/`: navegación, formulario, formatos, cliente HTTP, campos compartidos de pago y comprobante de ventas.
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
| Cambiar la integración del catálogo de celulares | `features/public/celulares/apiCatalogoCelulares.ts` |
| Cambiar la composición o los textos del catálogo | `features/public/celulares/CatalogoCelulares.tsx` |
| Cambiar la apariencia del catálogo | `features/public/celulares/catalogoCelulares.css` |
| Cambiar la integración del catálogo de pantallas | `features/public/pantallas/apiCatalogoPantallas.ts` |
| Cambiar la composición o búsqueda de pantallas | `features/public/pantallas/CatalogoPantallas.tsx` |
| Cambiar la apariencia del catálogo de pantallas | `features/public/pantallas/catalogoPantallas.css` |
| Añadir un módulo administrativo | `features/admin/PanelAdmin.tsx`, `features/admin/compartido/` y `features/admin/modulos/` |
| Cambiar datos iniciales de celulares | `features/admin/modulos/celulares/datosCelulares.ts` |
| Cambiar campos del formulario de celulares | `features/admin/modulos/celulares/camposCelular.ts` |
| Cambiar reglas o interfaz de celulares | `features/admin/modulos/celulares/CelularesPanel.tsx` |
| Cambiar datos iniciales de pantallas | `features/admin/modulos/pantallas/datosPantallas.ts` |
| Cambiar campos del formulario de pantallas | `features/admin/modulos/pantallas/camposPantalla.ts` |
| Cambiar reglas o interfaz de pantallas | `features/admin/modulos/pantallas/PantallasPanel.tsx` |
| Cambiar clientes, técnicos, ganancias, reportes o usuarios | `features/admin/modulos/<modulo>/` |
| Cambiar moneda, códigos, teléfono o imágenes | `features/admin/compartido/formatos.ts` |
| Cambiar la URL o el manejo general de la API | `features/admin/compartido/api.ts` y `.env` |
| Cambiar ventas, pagos o el comprobante | `features/admin/compartido/apiVentas.ts`, `CamposPagoVenta.tsx` y `ComprobanteVenta.tsx` |
| Conectar un módulo todavía temporal | Su carpeta en `features/admin/modulos/` y un adaptador que use `compartido/api.ts` |
| Cambiar apariencia compartida del panel | `features/admin/compartido/estilos/` |

## Backend

`backend/src/` organiza la configuración y conexión en `config/` y `database/`. Los dominios persistentes implementados viven en `autenticacion/`, `clientes/`, `tecnicos/`, `celulares/`, `pantallas/`, `ganancias/`, `ventas/` y `catalogo-publico/`, con entidades, esquemas de validación, servicios, controladores y módulos. Las migraciones en español aplicadas se conservan en `backend/database/migrations-es/`.

## Convenciones

- Los nombres de carpetas y de la lógica del negocio están en español.
- Los nombres técnicos de librerías externas y las clases CSS heredadas pueden permanecer en inglés para evitar romper sus contratos.
- Un recurso reutilizado por áreas públicas y privadas pertenece a `features/shared/`.
- Los datos editoriales se mantienen fuera de los componentes cuando pueden declararse como configuración.
- Los módulos administrativos comparten únicamente navegación, formularios, formatos y el almacén temporal ubicados en `features/admin/compartido/`.
- Los archivos `datos*.ts` contienen demostraciones reemplazables por la API; los archivos `modelo.ts` contienen los tipos del dominio.
- Cada módulo administrativo expone una entrada estable mediante `index.ts`.
- Las imágenes de `assets/` y las referencias de `references/` no deben eliminarse durante refactorizaciones estructurales.
