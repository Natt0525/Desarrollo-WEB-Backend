# Panel administrativo frontend

El panel privado de ZION TECH incluye los módulos Celulares, Pantallas, Clientes, Técnicos y Ganancias. Celulares, Pantallas, Clientes y Técnicos utilizan la API NestJS y `bdtecnico2`; Ganancias todavía conserva datos temporales durante la sesión.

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
- Guarda las fotografías en el backend y recupera la misma galería al editar o recargar. Admite hasta cinco archivos JPG, PNG o WebP de 3 MB cada uno.
- Mantiene abiertos los formularios ante errores, muestra mensajes asociados y conserva los valores ingresados.
- Agrupa el formulario largo en identificación, estado técnico, compra y venta, y control interno con fotografías.
- Los paneles laterales encierran el foco, cierran con Escape, vuelven inerte el fondo y restauran el foco al control de origen.
- Usa jerarquía de encabezados, indicadores seleccionados que no dependen solo del color, iconos SVG y objetivos táctiles de al menos 44 px.
- Aplica la paleta accesible del panel: primario `#2447B8`, texto secundario `#566170` y bordes de controles `#8792A2`.

## Pantallas

- Registra marca, modelo, compatibilidad, tecnología, marco, panel original, stock, precio y costo.
- Conserva proveedor, cobertura y ubicación como información privada.
- Permite buscar por marca, modelo, código o tecnología.
- Permite cargar hasta cinco fotografías JPG, PNG o WebP de 3 MB cada una y recorrerlas mediante una galería de miniaturas accesible.
- Registra ventas por cantidad y descuenta las existencias durante la sesión.
- Permite editar los datos de una referencia existente sin alterar su código ni stock, conservar la fotografía actual o reemplazarla por un archivo persistente.
- Permite ajustar manualmente el stock a cualquier entero igual o mayor que cero para registrar devoluciones, reposiciones o correcciones posteriores a una venta.

## Clientes

- Mantiene un registro independiente, sin conexión con órdenes, ventas, celulares ni pantallas.
- Registra nombre, dirección opcional, número de teléfono, modelo de celular y correo opcional, sin fotografías por ahora.
- El campo de modelo ofrece referencias frecuentes y también acepta modelos escritos libremente.
- Permite buscar por nombre, código, dirección, número, modelo o correo.
- Permite editar registros, desactivarlos mediante baja lógica y reactivarlos desde el filtro de inactivos.
- Valida el nombre, el número y el formato del correo antes de guardar.
- Presenta una tabla semántica en escritorio y fichas legibles en móvil.
- Carga y guarda los registros mediante la API; el modelo de celular se conserva en la columna `modelo_celular` añadida por la migración `002`.

## Técnicos

- Mantiene un registro independiente limitado a los datos básicos del personal.
- Registra nombre, cargo, especialidad y un código automático con formato `TEC001`.
- Limita la especialidad a Microsoldadura, Hardware o Software.
- Permite buscar, editar, desactivar y reactivar técnicos.
- Presenta una tabla semántica en escritorio y fichas legibles en móvil.
- Carga y guarda los registros mediante la API, incluidos los cambios de estado por baja lógica.

## Ganancias

- Conserva una planilla diaria con número, nombre del técnico, trabajo, modelo, monto cobrado, capital y monto ganado.
- El técnico se selecciona entre los registros activos del módulo Técnicos.
- El celular se selecciona entre los clientes activos que ya tienen un modelo registrado; no se aceptan modelos libres desde Ganancias.
- Calcula cada ganancia automáticamente como `Cobrado − Capital`.
- Permite seleccionar un mes y muestra solamente su total acumulado.
- Ordena las planillas diarias desde la fecha más reciente y permite abrir cada día.
- Permite registrar trabajos y actualiza los totales diarios y mensuales durante la sesión.
- El formulario está ordenado en tres pasos: equipo y trabajo, responsable y fecha, y montos con ganancia calculada antes de guardar.

## Réplica en Pantallas: avance de los seis pasos

El recorrido acordado se aplica al módulo de Pantallas sin modificar nuevamente Celulares:

1. **Completado:** edición de referencias existentes.
2. **Completado:** ajuste manual de stock, incluidas devoluciones y correcciones posteriores a una venta.
3. **Completado:** carga persistente y galería accesible de hasta cinco fotografías.
4. **Completado:** accesibilidad de los paneles laterales y formularios, incluidos foco, Tab, Escape, fondo inerte y restauración del foco.
5. **Completado:** agrupación semántica del formulario largo por identificación, compatibilidad, tecnología, inventario y control interno.
6. **Completado:** tabla semántica en escritorio y adaptación del inventario y la ficha a móvil.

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

La auditoría está implementada en Celulares y Pantallas. El detalle y las comprobaciones están registrados en `docs/admin-accessibility-color-audit.md`.

## Límites actuales

- Ganancias todavía no consume la API NestJS.
- Las imágenes de Celulares y Pantallas se guardan en el backend; la interfaz actual no permite cargar fotografías internas privadas.
- Las acciones de venta actualizan la disponibilidad o el stock persistente, pero todavía no generan ventas ni comprobantes.
- La autenticación definitiva, CAPTCHA, permisos y recuperación de contraseña siguen pendientes del backend.
