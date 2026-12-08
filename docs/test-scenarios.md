# Escenarios de prueba

## Usuarios y roles operativos

1. Iniciar sesión como propietaria y abrir Usuarios desde la navegación.
2. Crear una cuenta Editor con usuario, correo y contraseña intermedia o fuerte.
3. Confirmar que la cuenta aparece activa y que muestra cuatro permisos: clientes, inventario, ventas y reportes.
4. Iniciar sesión como Editor y verificar que Usuarios y Técnicos no aparecen y que la API responde 403 al intentar administrarlos.
5. Crear una cuenta Redactor y confirmar que solo puede abrir Clientes, Ganancias y Reportes.
6. Desactivar una cuenta distinta a la sesión actual, comprobar que sus sesiones abiertas se revocan y luego reactivarla.
7. Confirmar que el botón de la sesión actual está deshabilitado y que la API rechaza su autodesactivación.

Este documento reúne los recorridos verificables utilizados para comprobar el comportamiento de la aplicación.

Los escenarios actuales cubren los catálogos públicos, los módulos administrativos y los dominios persistentes implementados en el backend.

## Conexión del backend

1. Iniciar la base de datos local y confirmar que `bdtecnico2` contiene la migración `001`.
2. Iniciar NestJS con las variables locales de conexión.
3. Consultar `GET /health/database`.
4. Confirmar una respuesta `200` con estado `ok` y base `bdtecnico2`.
5. Confirmar que el backend no usa `synchronize: true` ni incluye contraseñas en archivos versionados.

## Autenticación administrativa

1. Con una base sin usuarios, crear una sola cuenta propietaria desde la pantalla de configuración inicial.
2. Confirmar que la contraseña se guarda como hash `scrypt` y se clasifica como intermedia o fuerte.
3. Resolver el CAPTCHA e iniciar sesión; comprobar que las rutas administrativas rechazan solicitudes sin token.
4. Fallar tres veces la contraseña, renovando el CAPTCHA, y comprobar el bloqueo temporal de 15 minutos.
5. Solicitar recuperación, usar el código temporal y comprobar que las sesiones anteriores quedan revocadas.
6. Cerrar sesión y verificar el registro de usuario, IP, navegador, evento, fecha y hora en `registros_acceso`.
7. Crear cuentas propietaria y técnica mediante `POST /usuarios` y comprobar los permisos de cada rol.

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

## API y frontend de Ganancias

1. Seleccionar un cliente activo con modelo de celular y un técnico activo.
2. Registrar un trabajo con fecha, monto cobrado y capital.
3. Confirmar que la API crea la orden, el trabajo completado, el pago y una comisión pendiente del 50 % de la ganancia positiva.
4. Recargar Ganancias y comprobar que la planilla conserva la orden, el técnico, el cliente, el modelo y los montos.
5. Corregir el capital y confirmar que la ganancia y la comisión se recalculen y persistan.
6. Confirmar que un cliente sin modelo o un técnico inactivo no pueda utilizarse.

## Reportes y documentación de API

1. Abrir Reportes con una sesión que tenga `reportes.ver` y seleccionar un mes con reparaciones o ventas.
2. Comparar ingresos, costos, comisiones y resultado neto con los registros de Ganancias y los comprobantes de venta.
3. Confirmar que el gráfico diario y la tabla desplegable muestran los mismos valores.
4. Descargar el PDF, comprobar la cabecera `application/pdf` y revisar el resumen y el detalle diario.
5. Consultar ambos endpoints sin sesión y confirmar una respuesta 401.
6. Abrir `/documentacion` fuera de producción y confirmar que Swagger enumera los endpoints y permite ingresar el token Bearer.

## Recuperación de cuenta por correo

1. Configurar Gmail con una contraseña de aplicación en el `.env` local y reiniciar el backend.
2. Solicitar recuperación mediante correo y mediante nombre de usuario; ambas opciones deben mostrar la misma respuesta genérica.
3. Confirmar que el mensaje llega al correo registrado y que el código vence después de 15 minutos.
4. Solicitar dos códigos con más de un minuto de separación y confirmar que el anterior deja de funcionar.
5. Restablecer la contraseña, comprobar que el código no puede reutilizarse y que las sesiones anteriores fueron revocadas.
6. Solicitar recuperación para una cuenta inexistente y confirmar que la respuesta no permite distinguirla de una cuenta válida.

## Integración del frontend con inventarios

1. Iniciar backend y frontend y abrir los módulos Celulares y Pantallas.
2. Confirmar que una base vacía muestre una explicación y permita registrar el primer elemento.
3. Registrar y editar un celular; recargar la página y comprobar que conserva sus datos.
4. Cambiar su disponibilidad y comprobar el mismo valor después de recargar.
5. Registrar y editar una pantalla; ajustar su stock y comprobar la persistencia después de recargar.
6. Detener el backend y confirmar que ambos paneles muestren un error de conexión con una acción para reintentar.

## Ventas, pagos y comprobantes

1. Iniciar sesión con un usuario que tenga `ventas.gestionar` y registrar la venta de un celular disponible.
2. Confirmar que se creen una venta, un ítem, el pago y un movimiento de inventario, y que el celular quede vendido.
3. Registrar la venta de varias pantallas y comprobar que el stock se descuente una sola vez.
4. Seleccionar pago mixto, usar dos métodos diferentes y confirmar que ambos montos sumen exactamente el total.
5. Intentar pagar un total incorrecto o vender más stock del disponible y comprobar que ninguna tabla ni existencia cambie.
6. Recuperar `GET /ventas/:codigo`, comparar su total y pagos con la venta y abrir la impresión del comprobante.
7. Consultar las rutas sin sesión o sin permiso y confirmar respuestas `401` y `403`.

## Integración de catálogos públicos

1. Registrar un celular disponible, otro vendido y una pantalla activa desde la administración.
2. Consultar `GET /catalogo-publico/celulares` y confirmar que aparece el disponible pero no el vendido.
3. Consultar `GET /catalogo-publico/pantallas` y confirmar que aparece la pantalla activa con stock y compatibilidades.
4. Confirmar que las respuestas no contienen IMEI, costos, proveedores, garantía interna, ubicación, notas, estado administrativo ni fechas internas.
5. Añadir una fotografía privada a un celular y confirmar que su ruta no aparece en la respuesta pública.
6. Desactivar los registros y confirmar que dejan de aparecer en ambos catálogos.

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
