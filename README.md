# Proyecto Celus

Repositorio de código: [Natt0525/Desarrollo-WEB-Backend](https://github.com/Natt0525/Desarrollo-WEB-Backend)

La aplicación web todavía no tiene una dirección pública de despliegue. Ya cuenta con una configuración Docker Compose para frontend, API y MariaDB; la guía está en [despliegue-docker.md](docs/despliegue-docker.md). Kubernetes y la publicación definitiva permanecen pendientes en el [plan de implementación](docs/implementation-plan.md#etapa-4-entrega-y-despliegue).

## Retomar el proyecto

Leer primero [el punto de retomada](docs/progress.md) para conocer el estado guardado y después [el orden de tareas pendientes](docs/implementation-plan.md#orden-para-retomar).

1. Iniciar el servicio MySQL de XAMPP.
2. En una terminal ubicada en `backend/`, ejecutar `npm.cmd run start:dev`.
3. Comprobar `http://localhost:3000/health/database`: debe responder con `status: "ok"` y `database: "bdtecnico4"`.
4. En otra terminal ubicada en `frontend/`, ejecutar `npm.cmd run dev` y abrir la dirección que muestre Vite; el puerto puede variar si el predeterminado está ocupado.

El esquema en español ya está instalado en `bdtecnico4`. No repetir su importación para iniciar la aplicación ni importar el respaldo de tablas en inglés.

Para trasladar la instalación con sus datos y fotografías a un servidor, consulte [Despliegue con Docker Compose](docs/despliegue-docker.md#migración-inicial-desde-xampp). El procedimiento usa el script protegido `scripts/restaurar-docker.sh`.

Aplicación para la gestión de un taller de celulares, con una portada pública en React y un backend en NestJS.

## Estructura principal

```text
proyectos celus/
├── backend/                 API NestJS
├── docs/                    Requisitos, decisiones y escenarios de prueba
├── frontend/                Aplicación React/Vite
├── references/              Material de consulta; no forma parte del código productivo
│   ├── ifixit-galaxy-s10/   Guía, capturas y fotografías de desmontaje
│   ├── source-documents/    Documentos originales recibidos
│   ├── test-evidence/       Capturas y evidencias de revisión
│   └── visual-style/        Referencias de estilo, color y composición
└── AGENTS.md                Reglas de trabajo del repositorio
```

## Frontend

El código de `frontend/src/features/` se organiza por área funcional:

```text
features/
├── public/inicio/           Portada, contenido y anatomía fotográfica
├── shared/phone-explorer/   Motor visual 3D aislado
└── admin/
    ├── PanelAdmin.tsx       Entrada y selección del módulo activo
    ├── acceso/              Acceso administrativo
    ├── compartido/          Navegación, utilidades, estado y estilos comunes
    └── modulos/
        ├── celulares/       Inventario de celulares
        ├── pantallas/       Inventario de pantallas
        ├── clientes/        Registro de clientes y sus celulares
        ├── tecnicos/        Registro del personal técnico
        └── ganancias/       Planillas diarias y acumulados mensuales
```

`frontend/src/App.tsx` coordina la portada, el login y el panel privado. Los estilos generales están en `frontend/src/styles/`. Los recursos visuales consumidos por la aplicación permanecen en `frontend/src/assets/`. Las capturas de validación están en `frontend/design-previews/` y las utilidades de revisión en `frontend/scripts/`.

La estructura técnica está documentada en `docs/code-structure.md`. El mapa práctico para encontrar cada módulo y saber qué archivo modificar está en `docs/project-map.md`. La guía visual general está en `docs/guia-mantenimiento.pdf`. La guía específica para mantener la portada y los catálogos está en `docs/guia-parte-publica.pdf`. Ambas conservan su fuente editable HTML en `docs/`.

## Comandos de validación

Desde `frontend/`:

```powershell
npm.cmd run dev
npm.cmd run build
npm.cmd run lint
```

Desde `backend/`:

```powershell
npm.cmd run start:dev
npm.cmd run build
npm.cmd run lint
npm.cmd run test
```
