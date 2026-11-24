# Panel administrativo frontend

El panel privado de ZION TECH incluye los módulos Celulares, Pantallas, Clientes, Técnicos y Ganancias. Los datos se mantienen durante la sesión del navegador y vuelven a sus valores iniciales al recargar; la persistencia definitiva se incorporará con el backend.

## Acceso local

Desde `frontend/`:

```powershell
npm.cmd run dev
```

Abrir `http://localhost:5173/#inventario`.

## Celulares

- Registra modelo, memoria, color, estado, batería, precio, costo, IMEI privado, garantía, componentes y hasta cinco fotografías.
- Permite buscar y filtrar por disponibilidad.
- Muestra una tabla semántica en escritorio que se reorganiza como tarjetas en móvil, además de la ficha técnica y las notas internas de cada unidad.
- Registra la venta y marca la unidad como vendida durante la sesión.
- Permite editar la unidad, reemplazar su galería, ajustar el estado y devolver un equipo vendido a Disponible o Reservado.
- Mantiene abiertos los formularios ante errores, muestra mensajes asociados y conserva los valores ingresados.
- Agrupa el formulario largo en identificación, estado técnico, compra y venta, y control interno con fotografías.
- Los paneles laterales encierran el foco, cierran con Escape, vuelven inerte el fondo y restauran el foco al control de origen.
- Usa jerarquía de encabezados, indicadores seleccionados que no dependen solo del color, iconos SVG y objetivos táctiles de al menos 44 px.
- Aplica la paleta accesible del panel: primario `#2447B8`, texto secundario `#566170` y bordes de controles `#8792A2`.

## Pantallas

- Registra marca, modelo, compatibilidad, tecnología, marco, panel original, stock, precio y costo.
- Conserva proveedor, cobertura y ubicación como información privada.
- Permite buscar por marca, modelo, código o tecnología.
- Registra ventas por cantidad y descuenta las existencias durante la sesión.
- Permite editar los datos de una referencia existente sin alterar su código, stock ni fotografía.
- Permite ajustar manualmente el stock a cualquier entero igual o mayor que cero para registrar devoluciones, reposiciones o correcciones posteriores a una venta.

## Clientes

- Mantiene un registro independiente, sin conexión con órdenes, ventas, celulares ni pantallas.
- Registra nombre, número de teléfono y correo opcional.
- Permite buscar por nombre, código, número o correo.
- Permite editar registros, desactivarlos mediante baja lógica y reactivarlos desde el filtro de inactivos.
- Valida el nombre, el número y el formato del correo antes de guardar.
- Presenta una tabla semántica en escritorio y fichas legibles en móvil.

## Técnicos

- Mantiene un registro independiente limitado a los datos básicos del personal.
- Registra nombre, cargo, especialidad y un código automático con formato `TEC001`.
- Limita la especialidad a Microsoldadura, Hardware o Software.
- Permite buscar, editar, desactivar y reactivar técnicos.
- Presenta una tabla semántica en escritorio y fichas legibles en móvil.

## Ganancias

- Conserva una planilla diaria con número, nombre del técnico, trabajo, modelo, monto cobrado, capital y monto ganado.
- El técnico se selecciona entre los registros activos del módulo Técnicos.
- Calcula cada ganancia automáticamente como `Cobrado − Capital`.
- Permite seleccionar un mes y muestra solamente su total acumulado.
- Ordena las planillas diarias desde la fecha más reciente y permite abrir cada día.
- Permite registrar trabajos y actualiza los totales diarios y mensuales durante la sesión.

## Réplica en Pantallas: avance de los seis pasos

El recorrido acordado se aplica al módulo de Pantallas sin modificar nuevamente Celulares:

1. **Completado:** edición de referencias existentes.
2. **Completado:** ajuste manual de stock, incluidas devoluciones y correcciones posteriores a una venta.
3. **Pendiente:** carga de hasta cinco fotografías, galería y conservación de imágenes al editar.
4. **Pendiente:** accesibilidad de los paneles laterales y formularios.
5. **Pendiente:** agrupación semántica de formularios largos.
6. **Pendiente:** adaptación móvil y semántica del inventario.

## Diseño adaptable

- La navegación administrativa contiene Celulares, Pantallas, Clientes, Técnicos y Ganancias.
- En escritorio se presenta como barra lateral.
- En móvil se convierte en una barra inferior de cinco opciones.
- Los formularios compartidos mantienen cierre con Escape y control del foco.

## Validación

```powershell
npm.cmd run build
npm.cmd run lint
```

## Estado de accesibilidad y color

La auditoría está implementada en Celulares y pendiente de replicar en Pantallas. El detalle y la lista de continuidad están registrados en `docs/admin-accessibility-color-audit.md`.

## Límites actuales

- No existe todavía persistencia MySQL ni conexión con la API NestJS.
- Las imágenes cargadas son temporales en el navegador.
- Las ventas actualizan el inventario de la sesión, pero todavía no generan comprobantes persistentes.
- La autenticación definitiva, CAPTCHA, permisos y recuperación de contraseña siguen pendientes del backend.
