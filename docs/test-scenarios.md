# Escenarios de prueba

Este documento reúne los recorridos verificables utilizados para comprobar el comportamiento de la aplicación.

Los escenarios actuales cubren los catálogos públicos, los módulos administrativos y los dominios persistentes implementados en el backend.

## Conexión del backend

1. Iniciar la base de datos local y confirmar que `bdtecnico2` contiene la migración `001`.
2. Iniciar NestJS con las variables locales de conexión.
3. Consultar `GET /health/database`.
4. Confirmar una respuesta `200` con estado `ok` y base `bdtecnico2`.
5. Confirmar que el backend no usa `synchronize: true` ni incluye contraseñas en archivos versionados.

## API de Clientes y Técnicos

1. Crear un cliente y un técnico con datos válidos y confirmar sus códigos automáticos.
2. Consultarlos por código y mediante la búsqueda de sus listados.
3. Modificar sus datos y comprobar que la respuesta conserve el código original.
4. Desactivarlos mediante baja lógica y confirmar que desaparezcan del listado activo.
5. Reactivarlos y comprobar que vuelvan a estar disponibles.
6. Enviar datos inválidos y confirmar una respuesta `400` sin guardar el registro.

## API de Celulares y Pantallas

1. Crear un celular con IMEI de 15 dígitos y una revisión diferente para glass, pantalla y batería.
2. Buscarlo por código, marca, modelo o IMEI; modificarlo, desactivarlo y reactivarlo.
3. Confirmar que un IMEI repetido sea rechazado y que los datos inválidos respondan con `400`.
4. Crear una pantalla con proveedor, tecnología, compatibilidad, precio, costo y stock.
5. Buscarla por marca, modelo o código compatible y filtrarla por tecnología.
6. Ajustar su stock a un entero no negativo; modificarla, desactivarla y reactivarla.

## Integración del frontend con inventarios

1. Iniciar backend y frontend y abrir los módulos Celulares y Pantallas.
2. Confirmar que una base vacía muestre una explicación y permita registrar el primer elemento.
3. Registrar y editar un celular; recargar la página y comprobar que conserva sus datos.
4. Cambiar su disponibilidad y comprobar el mismo valor después de recargar.
5. Registrar y editar una pantalla; ajustar su stock y comprobar la persistencia después de recargar.
6. Detener el backend y confirmar que ambos paneles muestren un error de conexión con una acción para reintentar.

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
