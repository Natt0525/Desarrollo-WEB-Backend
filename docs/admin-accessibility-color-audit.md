# Auditoría de accesibilidad y color del panel administrativo

Estado: implementada en Celulares; pendiente de replicar en Pantallas.

Fecha de revisión: 21 de noviembre de 2026.

Esta auditoría cubre únicamente los módulos administrativos de Celulares y Pantallas. La interfaz es visualmente consistente y adaptable, pero todavía no alcanza un nivel WCAG AA completo. Los cambios deben conservar la identidad tecnológica del proyecto y reducir la saturación visual sin sustituirla por un diseño distinto.

## Implementación confirmada en Celulares

El 23 de noviembre de 2026 se completó en Celulares el recorrido de mejora acordado:

- Se aumentó la escala tipográfica de la tabla, ficha, botones, formularios y datos operativos.
- Los errores de venta se muestran dentro del formulario sin cerrarlo, conservan valores y enfocan el primer campo inválido.
- Se incorporaron acciones visibles para editar equipos y ajustar su estado; un equipo vendido puede volver a Disponible o Reservado.
- Se eliminó la leyenda `FOTO DE REFERENCIA` y se habilitaron galerías de hasta cinco fotografías.
- Los paneles laterales y formularios gestionan foco inicial, ciclo de Tab, Escape, fondo inerte y restauración del foco.
- El formulario largo se agrupó semánticamente en secciones temáticas.
- El inventario se convirtió en una tabla HTML que se adapta como tarjetas en móvil, con encabezados jerárquicos y selección comunicada mediante texto y `aria-pressed`.
- Se aplicaron `env(safe-area-inset-bottom)`, objetivos táctiles de al menos 44 px, iconos SVG y estados de foco reforzados.
- Se aplicó la paleta propuesta: el primario alcanza 7.87:1 sobre blanco, el texto secundario 6.29:1 y los bordes de controles 3.15:1.
- `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd run dev` finalizaron correctamente.

## Continuidad obligatoria en Pantallas

Pantallas ya incorpora acciones visibles para editar referencias y ajustar manualmente el stock. Este ajuste admite aumentos por devoluciones, reposiciones o correcciones posteriores a una venta. La continuidad de accesibilidad y presentación sigue este orden:

1. Tipografía de inventario, fichas, datos privados, filtros y botones.
2. Errores locales en el formulario de venta sin cerrar el panel.
3. Carga y galería de hasta cinco fotografías, conservando las actuales cuando no se adjunten reemplazos.
4. Accesibilidad de paneles laterales y formularios: foco, Tab, Escape, fondo inerte y restauración.
5. Agrupación semántica del formulario largo.
6. Encabezados correctos, inventario semántico y adaptación a tarjetas móviles.
7. Paleta accesible, bordes de controles, estados seleccionados redundantes, iconos SVG y objetivos táctiles.
8. Área segura de la barra inferior y verificación de anchos de 360 a 1280 px.
9. Validación final con `npm.cmd run dev`, `npm.cmd run build` y `npm.cmd run lint`.

## Orden recomendado de implementación

1. Corregir el foco de los paneles laterales de detalle y venta.
2. Corregir la navegación móvil de Pantallas.
3. Comunicar semánticamente navegación, filtros y filas seleccionadas.
4. Aumentar la escala tipográfica y ajustar contrastes.
5. Mejorar errores de formulario, encabezados y estructura de inventarios.

## Problemas de prioridad alta

### Foco de paneles laterales

Los paneles de ficha y venta declaran `role="dialog"` y `aria-modal="true"`, pero no mueven el foco al abrirse, no encierran la tabulación, no restauran el foco al control de origen y no vuelven inerte el contenido de fondo.

El formulario compartido sí tiene ciclo y restauración, pero su foco inicial puede caer sobre el botón invisible del fondo. Debe enfocarse el título, el botón de cierre o el primer campo visible.

Archivos relacionados:

- `frontend/src/features/admin/celulares/CelularesPanel.tsx`
- `frontend/src/features/admin/pantallas/PantallasPanel.tsx`
- `frontend/src/features/admin/compartido/FormularioTaller.tsx`

### Tipografía operativa demasiado pequeña

Persisten textos entre 7.5 y 11 px en códigos, compatibilidad, stock, estados, proveedor, ubicación, filtros y acciones. La escala objetivo es:

- 16 px para campos y contenido principal en móvil.
- 14 px para etiquetas, estados y datos operativos.
- 12 px solamente para metadatos secundarios.
- No utilizar tamaños entre 7 y 11 px para información necesaria.

Archivos relacionados:

- `frontend/src/features/admin/estilos/panel-admin.css`
- `frontend/src/features/admin/estilos/pantallas.css`

### Navegación móvil de Pantallas — corregida el 23 de noviembre de 2026

La navegación ya conserva las dos opciones en los breakpoints móviles. Sigue pendiente contemplar `env(safe-area-inset-bottom)` para la barra de gestos.

### Estados seleccionados

Las clases `active` y `selected` comunican el estado solo visualmente. Aplicar:

- `aria-current="page"` al módulo actual.
- `aria-pressed` a los filtros.
- `aria-selected` cuando las filas adopten semántica de selección.
- Un indicador visible adicional al color, como marca, borde, texto o icono.

## Problemas de prioridad media

### Encabezados

“Inventario de celulares” y “Venta de pantallas” deben ser el `h1` de cada módulo. El modelo seleccionado debe ser `h2` y las secciones internas deben continuar la jerarquía sin saltos.

### Inventarios

Los inventarios tienen columnas y encabezados visuales, pero están construidos con botones y `span`. Evaluar una tabla semántica en escritorio que conserve la presentación de tarjetas en móvil. Si se mantiene una lista seleccionable, debe tener nombre, rol y estado de selección claros.

### Formularios y errores

Mantener abierto el formulario cuando exista un error, conservar sus valores, mostrar el mensaje junto al campo y conectarlo mediante `aria-invalid` y `aria-describedby`. Después de un envío fallido, enfocar el primer campo inválido o un resumen de errores enlazado.

### Objetivos táctiles

La mayoría de los controles principales alcanza 44 px. Deben ampliarse especialmente “Guardar notas”, las casillas de confirmación y cualquier enlace pequeño de “Ver ficha”.

### Iconos

Sustituir los glifos tipográficos de navegación por iconos SVG de una familia consistente. Los iconos decorativos junto a texto visible deben llevar `aria-hidden="true"`.

## Evaluación del color actual

El azul `#174DFF` sobre blanco alcanza aproximadamente 5.93:1 y cumple WCAG AA para texto normal. El problema principal es su saturación y uso simultáneo en navegación, botones, filtros, enlaces, bordes y selección.

Varios grises secundarios no alcanzan 4.5:1:

| Combinación | Contraste aproximado |
| --- | ---: |
| `#68707D` sobre `#E9EBEF` | 4.19:1 |
| `#737B87` sobre `#F5F6F8` | 3.95:1 |
| `#747C88` sobre `#F5F6F8` | 3.90:1 |
| `#727A86` sobre `#F5F6F8` | 4.01:1 |

Los bordes `#C5CAD2` sobre blanco alcanzan aproximadamente 1.65:1 y resultan demasiado tenues para delimitar algunos controles.

## Paleta propuesta

| Función | Color |
| --- | --- |
| Primario | `#2447B8` |
| Primario al pasar o presionar | `#1C3691` |
| Selección suave | `#E9EEFF` |
| Texto principal | `#151922` |
| Texto secundario | `#566170` |
| Fondo general | `#F1F3F6` |
| Superficie | `#FFFFFF` |
| Bordes decorativos | `#CBD2DC` |
| Bordes de controles | `#8792A2` |
| Éxito | `#17734A` |
| Advertencia | `#8A4B00` |
| Error | `#B42318` |

El primario propuesto alcanza aproximadamente 7.87:1 frente al blanco. Debe reservarse el azul sólido para la acción primaria y el módulo activo; las filas seleccionadas pueden utilizar el fondo azul claro con texto oscuro.

## Aspectos que deben conservarse

- Identidad visual coherente entre Celulares y Pantallas.
- Imágenes con textos alternativos descriptivos.
- Estados de stock acompañados por texto.
- Indicadores globales de foco visibles.
- Etiquetas visibles en formularios.
- Avisos dinámicos con `role="status"`.
- Soporte para `prefers-reduced-motion`.
- Altura adecuada de los botones e inputs principales.
- Navegación limitada a Celulares y Pantallas.

## Validación después de implementar

- Probar teclado completo y restauración de foco en todos los diálogos.
- Probar lector de pantalla en navegación, filtros, inventarios y formularios.
- Verificar contraste de texto 4.5:1 y componentes gráficos 3:1.
- Revisar anchos de 360, 390, 768, 1024 y 1280 px.
- Probar orientación horizontal y aumento de texto al 200 %.
- Ejecutar `npm.cmd run build` y `npm.cmd run lint` desde `frontend/`.
