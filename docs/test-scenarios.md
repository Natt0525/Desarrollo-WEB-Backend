# Escenarios de prueba

Los escenarios actuales cubren los catálogos públicos y los módulos administrativos de Celulares y Pantallas.

## Catálogo público de pantallas

1. Abrir `#pantallas-disponibles` desde la tarjeta `Venta de pantallas` de la portada.
2. Buscar una referencia por marca, modelo y código compatible.
3. Combinar la búsqueda con los filtros AMOLED, Incell y LCD.
4. Confirmar que las referencias con stock aparezcan antes que las agotadas.
5. Revisar tecnología, marco, tipo de panel, unidades y precio sin exponer datos privados.
6. Abrir la consulta de WhatsApp y comprobar que incluya modelo, código y precio.
7. Forzar una búsqueda sin resultados, limpiar los filtros y recuperar la lista completa.

## Celulares

1. Registrar una unidad con IMEI de 15 dígitos, costo, precio y estado.
2. Buscarla por marca, modelo o código.
3. Abrir su ficha y revisar la información privada.
4. Registrar una venta con cliente, teléfono y precio válido.
5. Comprobar que la unidad quede marcada como vendida.

## Pantallas

1. Registrar una pantalla con compatibilidad, tecnología, stock, costo, precio y proveedor.
2. Filtrar por LCD, Incell o AMOLED.
3. Abrir la ficha y comprobar proveedor, cobertura y ubicación.
4. Vender una o varias unidades sin superar el stock disponible.
5. Comprobar el descuento exacto de existencias.

## Diseño adaptable

1. Revisar ambos catálogos públicos y ambos módulos administrativos a 1440, 1024, 768, 390 y 320 píxeles.
2. Comprobar que la navegación muestre únicamente Celulares y Pantallas.
3. Confirmar que no exista desplazamiento horizontal de la página.
4. Confirmar que no aparezcan errores de ejecución ni errores en consola.

## Comandos

```powershell
npm.cmd run build
npm.cmd run lint
```
