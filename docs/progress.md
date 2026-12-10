# Progreso

## Actualización - bitácora administrativa consultable (10 de diciembre de 2026)

- Se completó H-05 con `GET /bitacora-accesos`, protegido por `administracion.gestionar`. Admite búsqueda por usuario, IP o navegador, filtro de evento, intervalo de fechas, límite de 1 a 100 registros y paginación estable por fecha e identificador.
- La respuesta incluye usuario asociado o intentado, evento, dirección IP, navegador y fecha/hora en ISO. No expone contraseñas, tokens ni otros datos privados.
- El panel administrativo incorpora el noveno módulo, “Bitácora”, con filtros etiquetados, tabla de solo lectura, tarjetas responsive, estados de carga/error/vacío y paginación accesible.
- La navegación móvil compartida permite alcanzar los nueve módulos mediante desplazamiento horizontal, conserva controles de al menos 44 × 44 px y oculta únicamente la barra visual de desplazamiento.
- Validación: 69 pruebas habituales y 14 casos integrales contra MariaDB de XAMPP; build y lint correctos en backend y frontend. La auditoría de UI aprobó 66 comprobaciones en seis tamaños, teclado y texto ampliado.
- Próximo paso: preparar Docker para frontend, backend y dependencias de ejecución.

## Actualización - bootstrap y recuperación atómicos (10 de diciembre de 2026)

- Se cerraron A-01 y A-02 de la auditoría de seguridad. La primera cuenta propietaria exige `BOOTSTRAP_TOKEN`, un secreto explícito de al menos 32 caracteres que nunca se guarda en el repositorio.
- La creación inicial bloquea la fila del rol propietario y comprueba/crea el usuario dentro de una sola transacción. Dos solicitudes concurrentes producen exactamente una cuenta; la otra recibe `409`.
- El código de recuperación local queda desactivado por defecto mediante `ALLOW_LOCAL_RECOVERY_CODE=false`; solo puede habilitarse explícitamente fuera de producción. En producción el backend rechaza esa opción y exige correo configurado.
- El restablecimiento bloquea el token, cambia la contraseña, consume el código, revoca sesiones y registra la bitácora en una sola transacción. Un mismo código no puede cambiar dos veces la contraseña bajo concurrencia.
- La pantalla de configuración inicial solicita el secreto de bootstrap y `.env.example` documenta las nuevas variables sin incluir secretos reales.
- Validación: 65 pruebas habituales, build y lint de backend y frontend correctos. Las 13 pruebas integrales sobre una base temporal MariaDB aprobaron y limpiaron la base al terminar.
- Próximo paso: H-05, consulta administrativa paginada de la bitácora de accesos.

## Actualización - publicación del código y documentación (8 de diciembre de 2026)

- La rama principal del proyecto se publica en `https://github.com/Natt0525/Desarrollo-WEB-Backend`.
- Se actualizaron el README, el plan de implementación, el mapa del proyecto, los escenarios de prueba y los informes de auditoría para reflejar los cambios de navegación móvil, fortaleza de contraseña, bloqueo transaccional y límites de frecuencia.
- Las credenciales y archivos `.env` locales continúan excluidos del repositorio. La captura local `quepaso.png` no forma parte de la publicación.
- La dirección pública de la aplicación todavía está pendiente; se documentará después de completar Docker, Kubernetes y la validación del despliegue.
- Próximo paso funcional: H-05, consulta administrativa paginada de la bitácora de accesos.

## Actualización - límites de frecuencia en autenticación (8 de diciembre de 2026)

- Se completó la protección de aplicación de H-03/A-03 con `@nestjs/throttler` 6.8.0, compatible con NestJS 12. Solo las rutas sensibles llevan el guard; estado, sesión, cierre y los demás módulos no se limitan por accidente.
- Los límites se aplican por IP y, donde existe un identificador, también por cuenta o token normalizado: CAPTCHA 30/5 min por IP; login 15/15 min por IP y 10/15 min por cuenta; recuperación 5/15 min por IP y 3/15 min por cuenta; restablecimiento 10/15 min por IP y 5/15 min por token; bootstrap 5/h por IP y 3/h por usuario.
- Al excederlos la API responde `429`, un mensaje en español, encabezados `Retry-After-*` y encabezados de límite/restante para las solicitudes permitidas.
- `TRUST_PROXY_HOPS` permite declarar de 0 a 10 proxies conocidos. El valor seguro por defecto es 0, por lo que no se aceptan direcciones reenviadas si el despliegue no lo configura explícitamente.
- Se añadieron cinco pruebas HTTP del limitador: IP compartida con cuentas diferentes, una cuenta desde IP distintas, CAPTCHA, login, bootstrap, restablecimiento y confirmación de rutas no afectadas. Las 61 pruebas habituales pasan en 19 archivos.
- Las 11 pruebas integrales de bloqueo también pasan con el guard aislado, porque validan H-02 por separado. No quedan bases temporales; `GET /health/database` continúa respondiendo `ok` para `bdtecnico2`.
- Build y lint del backend pasan. `npm audit --omit=dev` informa 0 vulnerabilidades de producción. npm muestra avisos de motor en herramientas de desarrollo de Nest/Angular porque Node 24.11.1 es anterior a 24.15.0; no afectan el build ni las pruebas, pero conviene actualizar Node antes del despliegue.
- El almacenamiento del limitador es local a cada proceso, tal como provee NestJS. Al desplegar varias réplicas se deberá añadir un almacén compartido o el límite equivalente en el proxy/ingress; esa parte se realizará junto con Docker/Kubernetes.
- Próximo paso: H-05, consulta administrativa paginada de la bitácora de accesos.

## Actualización - contador de intentos y prueba de bloqueo (8 de diciembre de 2026)

- Se cerró H-02: el ingreso adquiere un bloqueo de escritura sobre la fila del usuario antes de leer o modificar sus intentos. El contador, la sesión y el evento de acceso se guardan dentro de la misma transacción.
- Los rechazos 401/423 se responden después de confirmar la transacción, para conservar los fallos y la bitácora. Si falla la escritura de la bitácora, se revierten las modificaciones del intento y no queda una sesión nueva.
- Tres errores consecutivos bloquean durante 15 minutos. Los intentos durante el bloqueo se registran como `inicio_fallido`, sin extender el vencimiento. Una clave correcta reinicia el contador; al vencer el bloqueo comienza un nuevo ciclo.
- El CAPTCHA matemático se conserva y su consumo ahora es condicional/atómico: una solicitud concurrente no puede reutilizarlo. Un CAPTCHA incorrecto o vencido no consume intentos de contraseña.
- Se mapeó la columna existente `fecha_evento` como `fechaEvento` y se registra explícitamente con la hora del evento. No se modificó el esquema ni se habilitó `synchronize`.
- Se incorporó `npm.cmd run test:auth:integration`: 11 casos HTTP con NestJS, repositorios reales y MariaDB, reloj controlado, tres/seis intentos concurrentes, nombre/correo, CAPTCHA de uso único, rollback, sesión revocada y campos completos de bitácora.
- Las pruebas crean una base aislada de nombre aleatorio, aplican las migraciones 001 y 004 allí y la eliminan al terminar. La primera ejecución aprobó los casos pero perdió conexión durante la limpieza; después de iniciar MariaDB se retiró esa base y la ejecución completa pasó. Se confirmó que no quedan bases temporales de autenticación; los registros del taller no se usaron para las pruebas.
- Validación: build y lint del backend correctos, 55 pruebas habituales y 11 de integración aprobadas. `start:dev` arrancó y `GET /health/database` respondió `ok` para `bdtecnico2` en MariaDB 10.4.32. Sigue pendiente repetir en MySQL si se exige ese motor en la entrega.
- Próximo paso: H-03 (límites de frecuencia) y H-05 (endpoint/pantalla de consulta administrativa de bitácora; el mapeo de fecha ya está completo).

## Actualización - navegación móvil y fortaleza de contraseña (8 de diciembre de 2026)

- Se completaron los cambios iniciados del indicador compartido `CampoContrasenaNueva`: muestra Sin evaluar, Débil, Intermedia o Fuerte en creación de propietario, recuperación y creación de usuarios. La ayuda es textual, accesible y usa los mismos criterios del backend; las claves inválidas no se envían.
- Se corrigió H-01 con una única fila móvil desplazable para los ocho módulos. Se retiraron las reglas contradictorias de Pantallas, Clientes y Órdenes; la barra reserva espacio para el área segura del dispositivo.
- `NavegacionAdmin` centra la opción activa al montarse y al cambiar el tamaño; también mantiene visible el foco al usar Tab. El ancho de las opciones permite ampliar el texto sin recortar sus etiquetas.
- `frontend/scripts/verificar-auditoria-ui.mjs` verificó los ocho módulos a 320, 375, 390, 768 y 1024 px, además de 844 × 390 horizontal: 48 combinaciones sin desbordamiento de página y con controles de al menos 44 × 44 px. También comprobó teclado y texto del menú al 200 %.
- Se verificaron 12 estados de contraseña en los tres formularios, el error accesible y la ausencia de envío al intentar crear un usuario inválido. Las 60 comprobaciones usan una API simulada y listados vacíos: no modifican la base y no sustituyen la prueba integral ni la revisión en teléfono físico.
- Evidencias: `pruebas/auditoria-ui/resultado.json` y seis capturas. Pasan build y lint del frontend; persiste la advertencia conocida de Three.js de 588,58 kB. El backend no cambió en este paso.
- Siguiente paso: H-02, actualización atómica de intentos y pruebas de bloqueo/bitácora; después H-03 (límites de frecuencia) y H-05 (consulta administrativa de bitácora).

## Actualización - auditoría de requisitos académicos

- Se contrastaron los catorce requisitos de evaluación con frontend, backend, migraciones, permisos, pruebas y documentación; el informe completo quedó en `docs/auditoria-requisitos-academicos-2026-12-08.md`.
- Nueve requisitos cumplen plenamente, tres cumplen con observaciones, la recuperación cumple condicionada a la configuración SMTP de producción y el funcionamiento móvil se considera parcial hasta corregir y probar la navegación con ocho módulos.
- Las brechas prioritarias son la barra móvil de Celulares/Pantallas, el indicador visible de fortaleza, las pruebas de bloqueo/bitácora y una consulta administrativa de los registros de acceso.
- Pasan build y lint de frontend y backend, además de 55 pruebas del backend en 18 archivos. El build conserva el chunk diferido conocido de Three.js de 588,58 kB.

## Actualización - auditoría de seguridad

- Se auditó autenticación, permisos, exposición de datos, archivos, configuración HTTP, sesiones, consultas y dependencias.
- Por decisión posterior se conserva el CAPTCHA matemático de suma y su flujo de uso único; no se integra un proveedor externo.
- La auditoría quedó registrada en `docs/auditoria-seguridad-2026-12-08.md`, con hallazgos priorizados para endurecimiento previo a producción.
- `npm audit --omit=dev` informó 0 vulnerabilidades de producción en ambos proyectos.
- Pasan build y lint de frontend y backend, además de 55 pruebas del backend en 18 archivos. El build conserva la advertencia conocida del paquete 3D de 588,58 kB.

## Actualización - prueba integral de Órdenes de reparación

- Se verificó el recorrido completo con frontend, API y `bdtecnico2`: recepción, dos trabajos, presupuesto versionado, aprobación, anticipo, pago, seguimiento, entrega y fotografías privadas.
- La orden persistente de evidencia es `OR-00002`, quedó en estado Entregado con Bs 550 pagados y Bs 50 de saldo.
- Se confirmaron dos versiones de presupuesto: la primera conserva la solicitud de cambio y la segunda permanece aprobada por Bs 600.
- Se adjuntaron tres fotografías de recepción, diagnóstico y entrega. El archivo respondió `401` sin sesión y `200` con sesión autenticada.
- Las diez capturas de pantalla y el resumen JSON de la ejecución se guardaron en `pruebas/`.
- El usuario propietario temporal fue desactivado y se dieron de baja lógica un cliente y un técnico huérfanos de un intento previo. Se conservaron el cliente `CL-006` y el técnico `TEC004` porque forman parte de la orden de evidencia.
- La revisión visual confirmó estados, jerarquía, navegación por pestañas y persistencia del listado final.

## Actualización - módulo de Órdenes de reparación

- Se añadió el módulo administrativo Órdenes con recepción, búsqueda por código, cliente, teléfono o equipo y filtro por estado.
- `GET`, `POST` y `PATCH /ordenes` y sus subrecursos están protegidos por `ordenes.gestionar`; una sesión sin ese permiso recibe `403` y una solicitud sin sesión recibe `401`.
- Cada orden conserva el cliente, equipo, falla, accesorios, verificación pendiente, diagnóstico, ubicación, siguiente paso y fechas de recepción, promesa y cierre.
- Una orden admite varios trabajos asignables a técnicos activos, con diagnóstico, estado, precio aprobado y costo de repuesto corregible posteriormente.
- Los presupuestos se guardan como versiones inmutables con sus items y la respuesta del cliente. Un cambio solicitado crea una versión nueva sin perder la anterior.
- Se incorporaron anticipos, pagos, reembolsos y cálculo de saldo. Las fotografías se almacenan fuera de la carpeta pública y se sirven únicamente desde un endpoint autenticado.
- El frontend ofrece una ficha con seguimiento, trabajos, presupuesto, pagos y fotos, estados de carga/error, navegación por teclado y adaptación móvil.
- No fue necesaria una migración: las tablas ya existen en `001_esquema_inicial.sql`; TypeORM continúa con `synchronize: false`.
- El backend arrancó con `OrdenesModule`, registró todas sus rutas y `GET /health/database` confirmó conexión con `bdtecnico2` en MariaDB 10.4.32.
- Pasan build y lint de frontend y backend, además de 55 pruebas del backend en 18 archivos. El build mantiene la advertencia conocida del paquete 3D de 588,58 kB.

## Actualización - permisos de lectura y gestión en Ganancias

- `GET /ganancias` conserva el permiso `reportes.ver` para permitir la consulta de la planilla.
- `POST /ganancias` y `PATCH /ganancias/:id/capital` ahora exigen `ordenes.gestionar`; una cuenta con acceso solo a reportes recibe `403` al intentar modificar datos.
- El permiso `ordenes.gestionar` ya formaba parte del esquema y de la cuenta propietaria, por lo que no fue necesaria una migración adicional.
- Ganancias funciona en modo de solo lectura para Editor y Redactor: carga únicamente la planilla y oculta las acciones de registro y corrección.
- Sin sesión, la consulta protegida responde `401`. Las pruebas automatizadas cubren `401`, `403`, lectura autorizada y escritura autorizada.
- Pasan build y lint de frontend y backend, además de 49 pruebas del backend en 16 archivos. El build conserva la advertencia conocida del paquete 3D de 588,58 kB.

## Actualización - módulo de usuarios y roles operativos

- Se añadió el módulo administrativo Usuarios para crear, buscar, filtrar, desactivar y reactivar cuentas persistentes.
- Los roles nuevos `editor` y `redactor` se aplicaron en `bdtecnico2` mediante la migración `005_roles_editor_redactor.sql`.
- Editor puede gestionar clientes, inventario y ventas, además de consultar reportes. Redactor puede gestionar clientes y consultar reportes.
- Solo las cuentas con `administracion.gestionar` pueden abrir Usuarios o consumir sus endpoints; editor y redactor no reciben ese permiso.
- La navegación ahora oculta módulos no autorizados y abre el primer módulo permitido para la sesión.
- La cuenta actualmente conectada no puede desactivarse a sí misma; al desactivar otra cuenta se revocan sus sesiones abiertas.
- Pasan build y lint de frontend y backend, además de 43 pruebas del backend en 15 archivos.

## Actualización - recuperación de cuenta mediante Gmail

- El código de recuperación de 15 minutos ahora puede enviarse al correo registrado mediante Gmail SMTP y una contraseña de aplicación.
- Las credenciales se leen únicamente desde variables de entorno; `.env.example` conserva marcadores y los archivos `.env` siguen fuera de Git.
- En producción el código nunca aparece en la respuesta. Fuera de producción se conserva el modo local cuando el correo no está configurado.
- La API mantiene una respuesta genérica para no revelar si una cuenta existe, invalida códigos anteriores y evita generar solicitudes repetidas durante el primer minuto.
- Si Gmail rechaza el envío, el código recién creado se invalida y el error técnico solo se registra en el backend.
- La interfaz indica que el código llegará al correo, admite autocompletado de código único y recuerda revisar correo no deseado.
- La configuración está explicada en `docs/recuperacion-cuenta-gmail.md`.
- La prueba real confirmó la autenticación SMTP, una respuesta `201` al solicitar la recuperación y el envío al correo registrado de la cuenta. El remitente configurado y el destinatario del usuario pueden ser direcciones diferentes.
- Pasan build y lint de frontend y backend, además de 37 pruebas del backend en 14 archivos.

## Actualización - reportes mensuales y documentación Swagger

- Se añadió el módulo administrativo Reportes con selección mensual, indicadores de ingresos, costos, comisiones, ganancia bruta y resultado neto.
- El gráfico estadístico compara ingresos y resultado neto por día mediante SVG accesible, leyenda textual, estados negativos y una tabla equivalente.
- `GET /reportes/mensual` calcula sus datos desde reparaciones terminadas y ventas completadas; no guarda totales duplicados.
- `GET /reportes/mensual.pdf` genera un PDF con resumen, origen de resultados y detalle diario, protegido por `reportes.ver`.
- Swagger está disponible en `/documentacion`, con especificaciones en `/documentacion/openapi.json` y `/documentacion/openapi.yaml`. En producción requiere `API_DOCS_ENABLED=true`.
- Se verificó el arranque contra `bdtecnico2`, la especificación OpenAPI respondió 200 y el reporte sin sesión respondió 401.
- Pasan build y lint de frontend y backend, además de 35 pruebas del backend en 13 archivos. El build mantiene la advertencia conocida del paquete de 588,58 kB.

## Actualización - ventas, pagos y comprobantes persistentes

- Se implementó el módulo `ventas` con `POST /ventas` y `GET /ventas/:codigo`, protegido por el permiso `ventas.gestionar`.
- La venta de un celular o una pantalla registra en una sola transacción la venta, su ítem, uno o varios pagos y el movimiento de inventario. Si una parte falla, no se descuenta la existencia.
- Los celulares quedan vendidos y las pantallas descuentan la cantidad confirmada con bloqueo pesimista para impedir ventas simultáneas sobre el mismo inventario.
- El cliente se reutiliza por teléfono cuando ya existe o se crea con un código persistente cuando es nuevo. El usuario de la sesión queda registrado como vendedor.
- El pago mixto conserva dos métodos y montos reales cuya suma debe coincidir con el total; no se almacena un método ficticio `mixto`.
- Celulares y Pantallas muestran el comprobante devuelto por la API, con detalle, cliente, vendedor, pagos y acción de impresión adaptable.
- La prueba real registró una venta temporal de Bs 400, dos pagos, un ítem y un movimiento, y redujo el stock de 3 a 1. El comprobante se recuperó por código y todos los datos temporales fueron eliminados al finalizar.
- Pasan build y lint de frontend y backend, además de 28 pruebas del backend en 11 archivos. El build mantiene la advertencia conocida del paquete de 588,58 kB.

## Actualización - autenticación y seguridad administrativa

- El acceso demostrativo fue reemplazado por autenticación persistente con sesiones opacas, vencimiento y cierre revocable.
- La primera apertura permite crear una única cuenta propietaria cuando la base todavía no tiene usuarios. Después, una propietaria puede crear usuarios con rol `propietario` o `tecnico` mediante la API.
- Las contraseñas se derivan con `scrypt`, se clasifican por fortaleza y se rechazan cuando son débiles.
- Cada ingreso exige un CAPTCHA de uso único. Tres contraseñas incorrectas bloquean la cuenta durante 15 minutos.
- La recuperación usa un código de 15 minutos, cambia la contraseña y revoca sesiones anteriores. El código solo se devuelve directamente fuera de producción mientras se integra un canal de entrega.
- Los eventos de acceso registran usuario, IP, navegador, fecha y hora. Las rutas administrativas exigen permisos.
- Se aplicó la migración `004_autenticacion_sesiones.sql` en `bdtecnico2`. La prueba real confirmó 401 sin sesión, 200 para propietaria, 403 para técnico sin permiso y 423 al tercer fallo. Las cuentas temporales fueron eliminadas.
- Pasan build y lint de ambos proyectos, además de 25 pruebas del backend en 10 archivos.
## Actualización — catálogos públicos persistentes

- Los catálogos públicos de celulares y pantallas dejaron de usar archivos de demostración y ahora consultan `GET /catalogo-publico/celulares` y `GET /catalogo-publico/pantallas`.
- El módulo público devuelve únicamente datos comerciales permitidos. Excluye IMEI, costos, proveedores, cobertura interna, ubicación, notas, estado administrativo y fotografías privadas.
- Los celulares vendidos, inactivos o dados de baja no se publican. Las pantallas inactivas o dadas de baja tampoco aparecen.
- El frontend conserva disponibilidad, stock, filtros, búsqueda por compatibilidad y mensajes de WhatsApp; además muestra estados de carga, error, catálogo vacío y galerías persistentes.
- La prueba real confirmó los filtros y comparó las claves públicas con marcadores privados. Los registros temporales se eliminaron al finalizar.
- Las validaciones pasan: build y lint de frontend y backend, además de 24 pruebas del backend en 9 archivos.

## Actualización — Ganancias persistentes

- Ganancias dejó de usar datos temporales y ahora carga clientes, técnicos, trabajos, pagos y comisiones mediante la API NestJS.
- Se implementó `GET /ganancias`, `POST /ganancias` y `PATCH /ganancias/:id/capital` con transacciones TypeORM sobre órdenes, trabajos, pagos y comisiones.
- Cada trabajo terminado conserva su orden, cliente, modelo, técnico, monto cobrado y capital. La comisión técnica permanece fija en 50 % de la ganancia positiva.
- El capital puede corregirse después del registro; la API recalcula la ganancia y la comisión en la misma operación.
- Se aplicó la migración `003_usuarios_opcionales_registro_servicios.sql` en `bdtecnico2` para permitir registros antes de implementar autenticación.
- Se verificó el recorrido real con un trabajo de Bs 300, capital inicial de Bs 100 y corrección a Bs 120. La API devolvió Bs 180 de ganancia y Bs 90 de comisión; todos los datos temporales se eliminaron al finalizar.
- Las validaciones pasan: build y lint de frontend y backend, además de 22 pruebas del backend en 8 archivos. El build mantiene la advertencia conocida por un paquete de 588,58 kB.

Este documento registra el avance confirmado de la implementación.

## Punto de retomada — 7 de diciembre de 2026

La sesión terminó después de traducir el esquema y conectar el backend a `bdtecnico2`. El detalle de lo completado está en «Base de datos y conexión del backend»; el orden de trabajo pendiente está en [implementation-plan.md](implementation-plan.md#orden-para-retomar).

- La migración española ya está aplicada: no volver a ejecutar el esquema inicial sobre esta base.
- No se trasladaron los registros de la base anterior a la nueva.
- El arranque local fue verificado: el backend respondió en el puerto 3000, `GET /health/database` confirmó `bdtecnico2` y el frontend respondió en el puerto 5173 con acceso CORS correcto a la API.
- Se creó un celular temporal mediante la API y se recuperó en una carga nueva del inventario, confirmando la persistencia. El registro de prueba fue eliminado físicamente al finalizar.
- Las últimas validaciones pasaron: build y lint de ambos proyectos, y 20 pruebas del backend. El build del frontend mostró una advertencia por un paquete de más de 500 kB.
- Las fotografías de celulares y pantallas se guardan en el backend y sus rutas y metadatos se conservan en `bdtecnico2`. Los archivos privados de celulares no se incluyen en las respuestas actuales.

- Se agregó `docs/guia-mantenimiento.pdf` junto con su fuente editable HTML para explicar la estructura, los estilos, los botones y el almacenamiento temporal del prototipo.
- Se agregó `docs/guia-parte-publica.pdf` con su fuente HTML editable para localizar y mantener la portada, navegación, WhatsApp, catálogos, imágenes y estilos responsive.

Última actualización: 7 de diciembre de 2026.

## Base de datos y conexión del backend

- Se creó la migración inicial `001_initial_schema.sql` con 29 tablas y se aplicó sobre `bdtecnico`.
- Se aplicó `migrations-es/001_esquema_inicial.sql` sobre `bdtecnico2`, con las mismas 29 tablas, columnas, relaciones, restricciones y valores enumerados en español; `bdtecnico` permanece intacta.
- El backend quedó configurado para `bdtecnico2` y sus entidades activas apuntan a tablas y columnas en español.
- Se validó la integración real creando y leyendo datos temporales de clientes, celulares, revisiones, pantallas, compatibilidades y proveedores; los registros de prueba se eliminaron al finalizar.
- Se comprobaron 36 claves foráneas, dos roles y siete permisos iniciales; todavía no se creó ningún usuario.
- Se configuró NestJS con `ConfigModule` y TypeORM mediante variables de entorno, sin sincronización automática del esquema.
- Se añadió `GET /health/database` para comprobar la conexión y la base seleccionada.
- Se implementaron los módulos persistentes de Clientes y Técnicos con controladores, servicios, repositorios TypeORM, validación de solicitudes y baja lógica.
- Se aplicó la migración `002_modelo_celular_clientes.sql` para conservar el modelo de celular opcional utilizado por el formulario de Clientes.
- Se comprobaron contra `bdtecnico` la creación, búsqueda, edición, desactivación y reactivación de ambos dominios; los registros temporales de prueba fueron eliminados al finalizar.
- Se implementaron Celulares y Pantallas con validación, búsquedas, filtros, baja lógica, revisiones técnicas, compatibilidades, proveedores y ajuste de stock.
- Se implementó la carga persistente de imágenes JPG, PNG y WebP de hasta 3 MB, con un máximo de cinco fotos públicas por celular, reemplazo al editar y acceso mediante rutas públicas controladas.
- Se verificó con datos reales que las fotografías sobreviven a una nueva consulta y a la edición del inventario, que seis archivos son rechazados y que una fila privada no aparece en la respuesta. Los registros y archivos de prueba se eliminaron al finalizar.
- Se comprobó el recorrido persistente de ambos inventarios contra `bdtecnico`; los equipos, relaciones y proveedor temporales fueron eliminados al finalizar.
- El backend compila, supera el análisis estático y completa sus 20 pruebas automatizadas.
- La conexión local a `bdtecnico2` en XAMPP fue verificada con MariaDB 10.4.32. El requisito confirmado continúa siendo MySQL, por lo que esta diferencia deberá resolverse antes de la entrega si se exige específicamente ese motor.

## Experiencia visual e interacción 3D

- Se sustituyó la dirección editorial inicial por una identidad tecnológica en azul eléctrico, blanco y negro mate.
- Se creó un modelo tridimensional ficticio de un celular Android con Three.js.
- El modelo incluye pantalla OLED, capa táctil, vidrio, batería, cámaras, placa principal, módulo USB-C, altavoz, motor de vibración, cables flex, marco y tapa trasera.
- El teléfono puede abrirse por capas, volver a montarse, girarse por arrastre y seleccionar componentes desde el modelo o desde una lista.
- La pieza seleccionada se destaca en azul y muestra su nombre, material y función.
- Se añadieron deslices horizontales y animaciones ligadas al scroll con GSAP ScrollTrigger.
- La experiencia se adaptó a escritorio y móvil, con soporte para movimiento reducido.
- Se guardaron capturas de revisión en `frontend/design-previews/`.
- La compilación y el lint del frontend finalizan correctamente.

## Portada fotográfica de anatomía

- Se reemplazó el celular 3D como protagonista de la portada por una estación de diagnóstico basada en fotografías reales de desmontaje.
- La estación recorre cuatro estados: apertura, aislamiento, diagnóstico y extracción de placa.
- La interfaz conserva lectura técnica, navegación por teclado, recorrido automático pausado por interacción y soporte para movimiento reducido.
- La dirección visual se equilibró con fondos claros, una sola señal azul y secciones de menor densidad.
- Las fotografías de referencia mantienen atribución y enlace a la guía original de iFixit.

## Refinamiento de la portada pública

- Se reorganizó la navegación principal para que las secciones y el estado activo sean fáciles de reconocer.
- Se reemplazaron frases técnicas o ambiguas por mensajes centrados en lo que entiende el cliente: diagnóstico claro, precio acordado y seguimiento de la reparación.
- La sección de seguimiento ahora explica una reparación con pasos, precio enviado, aprobación pendiente y tiempo estimado.
- El servicio de equipos usados se presenta como `Celulares de medio uso` y enlaza directamente con los equipos publicados.
- Se ajustaron tipografías, alturas, espacios y proporciones del hero, la sección de servicios, la estación fotográfica y el pie de página.
- Las fotografías de diagnóstico e intervención se orientaron en espejo para integrarlas mejor con la composición.
- Se corrigió el recorrido automático de la estación para evitar que su bloque cambie de altura al comenzar una nueva vuelta.
- Se mantuvieron controles por teclado, enlace para saltar contenido y compatibilidad con movimiento reducido.

## Catálogo público de celulares

- Se creó la vista pública `#celulares-disponibles`, cargada de forma diferida desde `App.tsx`.
- La portada enlaza al catálogo mediante la acción `Ver disponibles` de la tarjeta `Celulares de medio uso`.
- Cada equipo muestra fotografía, disponibilidad, precio en bolivianos, memoria, almacenamiento, color, estado estético, batería, garantía, accesorios y componentes revisados.
- El catálogo muestra tanto equipos disponibles como reservados y siempre ordena primero los disponibles.
- Las consultas se preparan para WhatsApp con el modelo, código y precio del equipo seleccionado.
- La navegación del catálogo coloca a la izquierda la acción `Volver al menú principal` con una flecha orientada hacia atrás.
- El encabezado final usa el mensaje `Celulares listos para una nueva vida` y un recuento breve de disponibles y reservados.
- En escritorio se muestran dos tarjetas por fila. Una cantidad impar conserva el mismo ancho y no estira la última tarjeta.
- Se agregó separación clara entre tarjetas y se igualó su altura por fila para alinear las acciones inferiores aunque los nombres ocupen distintas líneas.
- Se redujeron el espacio superior, la escala del encabezado y el tamaño visual de las imágenes para mejorar la proporción general.
- La vista se adapta a tablet y móvil sin perder la jerarquía de estado, precio ni acción.

## Catálogo público de pantallas

- Se creó la vista pública `#pantallas-disponibles`, cargada de forma diferida desde `App.tsx`.
- La tarjeta `Venta de pantallas` de la portada abre el catálogo mediante la acción `Ver pantallas`.
- Se publicaron seis referencias con fotografía, marca, modelo, códigos compatibles, tecnología, presentación, tipo de panel, calidad, stock y precio en bolivianos.
- La búsqueda acepta marca, modelo o código compatible y puede combinarse con filtros para AMOLED, Incell y LCD.
- Las referencias con stock aparecen primero y las agotadas se mantienen visibles al final para permitir consultas de reposición.
- Los estados `Disponible`, `Últimas unidades` y `Agotada` se muestran con texto y color.
- Cada consulta de WhatsApp incluye la marca, el modelo, el código y el precio de la pantalla seleccionada.
- El catálogo no expone costo, proveedor, ubicación, cobertura ni notas internas del panel administrativo.
- En escritorio se muestran dos fichas por fila con altura equilibrada; en tablet y móvil pasan a una sola columna.
- Se agregaron estado vacío, foco visible, controles táctiles y compatibilidad con movimiento reducido.

## Panel administrativo frontend

- La estructura administrativa se reorganizó: los dominios viven en `features/admin/modulos/` y la infraestructura reutilizable en `features/admin/compartido/`.
- Se añadió `docs/project-map.md` con el árbol del proyecto, dependencias entre módulos y rutas concretas para cada tipo de cambio.

- Se incorporó nuevamente Clientes como un módulo simple e independiente, sin conexión con los demás dominios funcionales.
- Clientes registra nombre, dirección opcional, número, modelo de celular y correo opcional; permite buscar, editar, desactivar y reactivar registros durante la sesión, sin fotografías por ahora.
- Se incorporó Técnicos con nombre, cargo, especialidad, código automático `TEC001` y baja lógica.
- Se incorporó Ganancias con planillas diarias, cálculo `Cobrado − Capital` y total acumulado por mes.
- Ganancias permite seleccionar únicamente técnicos activos del módulo Técnicos y conserva la relación mediante su código.
- Ganancias permite registrar trabajos únicamente para celulares asociados a clientes activos.
- La navegación adaptable presenta Celulares, Pantallas, Clientes, Técnicos y Ganancias.
- Celulares, Pantallas, Clientes, Técnicos y Ganancias cargan y actualizan datos mediante la API NestJS.
- Los paneles muestran estados de carga, error y base vacía, y permiten registrar el primer elemento sin datos de demostración.
- Los cambios de disponibilidad de celulares y de stock de pantallas se guardan en `bdtecnico2`; el registro completo de ventas y comprobantes continúa pendiente.
- La compilación y el análisis estático finalizan sin errores; la advertencia de tamaño del frontend se registra en el punto de retomada.
- La guía de uso y las limitaciones actuales están registradas en `docs/frontend-administration.md`.
- El módulo de Celulares permite editar equipos, ajustar su estado y devolver unidades vendidas al inventario.
- Celulares admite hasta cinco fotografías por unidad y muestra una galería de miniaturas sin la leyenda de fotografía de referencia.
- Las galerías de Celulares y Pantallas admiten hasta cinco fotografías y se recuperan desde la API después de recargar; seleccionar imágenes nuevas al editar reemplaza las rutas y archivos públicos anteriores.
- El formulario de Celulares está agrupado por temas y conserva los datos cuando una validación falla.
- El inventario de Celulares usa una tabla semántica en escritorio y tarjetas adaptables en móvil.
- Los paneles de Celulares administran foco inicial, ciclo de tabulación, Escape, fondo inerte y restauración del foco.
- Celulares aplica la paleta accesible auditada, iconos SVG, estados seleccionados redundantes y controles táctiles de al menos 44 px.
- La compilación, el lint y el arranque de desarrollo se comprobaron después de estos cambios.
- El módulo de Pantallas permite editar referencias conservando su código y stock, y reemplazar hasta cinco fotografías de forma persistente.
- Pantallas permite ajustar manualmente el stock para registrar reposiciones, devoluciones o correcciones posteriores a una venta.
- Pantallas incorpora una galería accesible, paneles con gestión completa del foco, un formulario agrupado semánticamente y un inventario adaptable con tabla semántica.
- La réplica del recorrido de Celulares en Pantallas queda completada en sus 6 pasos.
- La revisión visual confirmó ausencia de desbordamiento horizontal en 390 y 1280 px; la compilación y el lint del frontend finalizaron correctamente.
- Clientes y Técnicos sustituyeron sus datos de demostración por la API persistente, con estados de carga y error, creación, edición, baja lógica y reactivación.
- El recorrido real confirmó que el modelo del cliente y la especialidad del técnico sobreviven a la edición; los registros temporales de verificación se eliminaron al finalizar.
- La revisión visual de Clientes en 1280 px y Técnicos en 390 px no detectó desbordamiento horizontal. Build y lint de ambos proyectos y las 20 pruebas del backend finalizaron correctamente.

## Próxima etapa

Consultar el [orden para retomar](implementation-plan.md#orden-para-retomar). Esa lista centraliza las tareas pendientes; este documento conserva el estado y las comprobaciones realizadas.
