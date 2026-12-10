# Auditoría de cumplimiento de requisitos académicos

Fecha: 8 de diciembre de 2026

## Seguimiento posterior - H-05 completado

El 10 de diciembre de 2026 se completó H-05. `GET /bitacora-accesos` exige sesión y `administracion.gestionar`, acepta búsqueda, evento, fechas y paginación, y devuelve usuario, IP, navegador, evento y fecha/hora. El panel incluye una pantalla responsive de solo lectura. Pasaron 14 pruebas integrales sobre MariaDB de XAMPP y 69 pruebas habituales; la auditoría de interfaz verificó los nueve módulos en seis tamaños con 66 comprobaciones. Las afirmaciones posteriores que dicen que H-05 sigue abierto se conservan únicamente como registro histórico de la auditoría original.
Proyecto auditado: ZION TECH
Alcance: frontend React/Vite, backend NestJS, migraciones MySQL, pruebas automatizadas y documentación del repositorio.

## Seguimiento posterior — H-01 y H-04

El dictamen siguiente conserva el estado de la auditoría original. Después se completaron el indicador de fortaleza en los tres formularios de contraseña nueva (H-04) y la navegación móvil compartida (H-01). Se verificaron 48 combinaciones de módulo y tamaño, 12 estados de contraseña y recorrido por teclado con texto del menú al 200 %. Evidencias en `../pruebas/auditoria-ui/`; ejecución desde `frontend/`: `node scripts/verificar-auditoria-ui.mjs`, con Vite iniciado y Chromium instalado (ruta configurable mediante `CHROME_PATH`).

La prueba intercepta la API con datos simulados y listados vacíos; no prueba persistencia ni acceso real. Se mantiene pendiente la validación integral en teléfono físico.

## Seguimiento posterior — H-02

H-02 quedó corregido con una transacción y bloqueo de la fila del usuario. Las respuestas 401/423 conservan el contador y la bitácora, los intentos durante el bloqueo se registran sin extenderlo y el CAPTCHA solo puede consumirse una vez, incluso bajo concurrencia. Se mapeó la columna existente `fecha_evento`.

Pasaron 11 pruebas HTTP con MariaDB y reloj controlado: tercer fallo, denegación hasta un milisegundo antes del vencimiento, ingreso al cumplir los 15 minutos, contador nuevo tras vencimiento, inicio/cierre y revocación, concurrencia por usuario/correo, CAPTCHA y rollback ante fallo de bitácora. Se ejecutan desde `backend/` con `npm.cmd run test:auth:integration`; el aislamiento y los requisitos están en `test-scenarios.md`.

H-03 y H-05 siguen abiertos; el endpoint/pantalla de consulta de bitácora aún no está implementado. El dictamen original de abajo se conserva como registro histórico.

## Seguimiento posterior — H-03

H-03 quedó protegido en la aplicación con `@nestjs/throttler`: CAPTCHA, login, bootstrap, recuperación y restablecimiento tienen límites diferenciados por IP y por cuenta/token. La respuesta al superar el límite es 429 e incluye el tiempo de reintento. `TRUST_PROXY_HOPS=0` evita confiar en `X-Forwarded-For` sin una configuración explícita.

Cinco pruebas HTTP comprueban IP compartida, cambio de IP, normalización de cuenta, límites por ruta y ausencia de efectos sobre rutas no seleccionadas. Para un despliegue con varias réplicas, el almacenamiento en memoria debe complementarse con un almacén compartido o límites equivalentes en el ingress. H-05 sigue abierto.

## 1. Dictamen ejecutivo

La aplicación implementa los catorce puntos solicitados a nivel arquitectónico. Nueve cumplen sin una brecha material, tres cumplen en código pero necesitan evidencia o presentación adicional para una defensa académica, uno depende de la configuración del entorno de producción y uno se considera parcial por una regresión probable de navegación móvil.

| Resultado | Cantidad | Requisitos |
| --- | ---: | --- |
| Cumple | 9 | Objetivo, menú, CRUD con baja lógica, React, NestJS, validaciones, PDF, gráfico, login/permisos/CAPTCHA |
| Cumple con observaciones | 3 | Fortaleza de contraseña, tres intentos y log de acceso |
| Cumple condicionado al entorno | 1 | Recuperación de contraseña por correo |
| Cumple parcialmente | 1 | Funcionamiento móvil |
| No cumple | 0 | Ninguno está completamente ausente |

El proyecto es presentable, pero no conviene afirmar que está al 100 % antes de corregir y demostrar los cuatro puntos de mayor riesgo:

1. Mostrar al usuario, antes de registrar la cuenta, si la contraseña es débil, intermedia o fuerte.
2. Añadir pruebas de integración del tercer intento, los 15 minutos de bloqueo, el desbloqueo y la bitácora.
3. Exponer una consulta administrativa de la bitácora que incluya expresamente `fecha_evento`.
4. Corregir y probar la barra de navegación móvil de Celulares y Pantallas con los ocho módulos visibles para una cuenta propietaria.

## 2. Método y criterio de auditoría

La evaluación no toma la documentación como prueba suficiente. Para cada requisito se contrastaron dependencias, componentes TSX, estilos usados, controladores, servicios, entidades, esquemas de validación, migraciones SQL, permisos, pruebas y compilaciones.

- **Cumple:** existe un flujo completo y verificable, sin una brecha material.
- **Cumple con observaciones:** la función existe, pero falta evidencia automatizada, presentación visible o endurecimiento importante.
- **Condicionado:** el código está completo, pero el resultado depende de variables o servicios externos.
- **Parcial:** una parte del requisito no puede garantizarse o presenta un defecto probable.
- **No cumple:** falta la capacidad esencial.

## 3. Resultado requisito por requisito

### R-01. Objetivo bien definido

**Resultado: Cumple. Confianza: alta.**

El objetivo está expresado en `docs/project-overview.md`: administrar un taller de reparación de celulares en Bolivia, controlar equipos, estados de reparación, cobros y comisiones. El modelo funcional lo respalda con clientes, técnicos, órdenes, inventarios, ventas, pagos, ganancias y reportes.

Evidencia: `docs/project-overview.md`, `docs/requirements.md`, `frontend/src/features/public/inicio/PaginaInicio.tsx` y `backend/src/ordenes/`.

Para la exposición oral conviene usar una frase estable: “Aplicación web para controlar las operaciones de un taller de reparación y venta de celulares, desde la recepción del equipo hasta el pago y el reporte financiero”.

### R-02. Por lo menos un menú

**Resultado: Cumple. Confianza: alta.**

Existen dos niveles de navegación: el menú público por secciones en `PaginaInicio.tsx` y el menú administrativo por módulos en `NavegacionAdmin.tsx`. El menú privado se filtra por permisos y marca la opción activa con `aria-current="page"`. Una cuenta propietaria puede acceder a Celulares, Pantallas, Clientes, Técnicos, Órdenes, Ganancias, Reportes y Usuarios.

Evidencia: `frontend/src/features/public/inicio/PaginaInicio.tsx:61`, `frontend/src/features/admin/compartido/NavegacionAdmin.tsx`, `permisosModulos.ts` y `PanelAdmin.tsx`.

### R-03. CRUD con eliminación lógica

**Resultado: Cumple. Confianza: alta.**

El módulo Técnicos demuestra el ciclo completo:

- Create: `POST /tecnicos`;
- Read: `GET /tecnicos` y `GET /tecnicos/:codigo`;
- Update: `PATCH /tecnicos/:codigo`;
- Delete lógico: `DELETE /tecnicos/:codigo` asigna `activo=false` y `fechaBaja`;
- restauración: `POST /tecnicos/:codigo/reactivar`.

La entidad usa `@DeleteDateColumn`, el listado puede incluir inactivos con `withDeleted()` y el servicio no elimina físicamente la fila. El mismo patrón existe en Usuarios, Clientes y Celulares.

Evidencia: `backend/src/tecnicos/tecnicos.controller.ts:21`, `tecnicos.service.ts:19`, `tecnicos.service.ts:90`, `tecnico.entity.ts:69`, `backend/database/migrations-es/001_esquema_inicial.sql:106` y `TecnicosPanel.tsx`.

### R-04. Frontend en React

**Resultado: Cumple. Confianza: alta.**

El frontend usa React 19, React DOM, TypeScript y Vite. Parte de `main.tsx`, monta `App.tsx` y organiza las vistas en componentes TSX. La compilación de producción pasó durante esta auditoría.

Evidencia: `frontend/package.json`, `frontend/src/main.tsx`, `frontend/src/App.tsx` y `frontend/src/features/`.

### R-05. Backend en NestJS

**Resultado: Cumple. Confianza: alta.**

El backend usa NestJS 12 con módulos, controladores, servicios, guard global, TypeORM y validación global. `main.ts` crea `NestExpressApplication` y `app.module.ts` registra los dominios. La compilación pasó durante esta auditoría.

Evidencia: `backend/package.json`, `backend/src/main.ts:9`, `backend/src/app.module.ts` y `backend/src/autenticacion/autenticacion.module.ts`.

### R-06. Validaciones en campos de entrada

**Resultado: Cumple. Confianza: alta.**

La validación tiene dos capas:

1. Frontend: campos semánticos, límites, expresiones regulares, mensajes junto al campo, `aria-invalid` y foco en el primer error.
2. Backend: esquemas Zod para body, query y params mediante `StandardSchemaValidationPipe` global.

Ejemplos: usuario de 3 a 80 caracteres, correo válido, rol permitido y contraseña limitada; técnico con nombre/cargo mínimos y especialidad enumerada; celular con IMEI de 15 dígitos, batería entre 0 y 100 y precio positivo; reporte con mes `AAAA-MM`; órdenes y ventas con enumeraciones, montos y cantidades restringidas.

Evidencia: `backend/src/main.ts:22`, `autenticacion.schemas.ts`, `tecnicos.schemas.ts`, `celulares.schemas.ts`, `ventas.schemas.ts`, `ordenes.schemas.ts` y `frontend/src/features/admin/modulos/usuarios/UsuariosPanel.tsx:62`.

Las reglas del frontend no sustituyen al backend: la API vuelve a validar antes de persistir.

### R-07. Por lo menos un reporte PDF

**Resultado: Cumple. Confianza: alta.**

`GET /reportes/mensual.pdf?mes=AAAA-MM` genera un PDF A4 con PDFKit. Incluye cabecera, ingresos, costos, comisiones, resultado, origen de resultados y detalle diario. Se devuelve como `application/pdf` con nombre descargable. La interfaz ofrece “Descargar PDF” y una prueba confirma la firma `%PDF-` y un tamaño mayor a 1.000 bytes.

Evidencia: `backend/src/reportes/reportes.controller.ts:17`, `reportes.service.ts:122`, `reportes.service.spec.ts:25`, `frontend/src/features/admin/modulos/reportes/ReportesPanel.tsx:88` y `apiReportes.ts:8`.

### R-08. Por lo menos un gráfico estadístico

**Resultado: Cumple. Confianza: alta.**

Reportes dibuja un gráfico SVG de barras que compara ingresos y resultado neto por día. El backend agrupa datos persistentes; el frontend no duplica totales. Tiene título, descripción, leyenda y una tabla alternativa con los mismos valores. En móvil el contenedor permite scroll horizontal y el resumen cambia de cuatro a una columna.

Evidencia: `backend/src/reportes/reportes.service.ts:59`, `frontend/src/features/admin/modulos/reportes/ReportesPanel.tsx:25`, `ReportesPanel.tsx:122` y `reportes.css:31`.

Observación UX: las barras no son focalizables y sus valores emergentes dependen de `<title>`, pero la tabla equivalente evita que el dato quede disponible solo por color o hover.

### R-09. Clasificar y proteger la contraseña

**Resultado: Cumple con observaciones. Confianza: alta en backend, media en demostración visual.**

El backend clasifica cada contraseña como `debil`, `intermedia` o `fuerte`. Rechaza las débiles en creación y restablecimiento, guarda la clasificación y deriva la contraseña con `scrypt`, sal aleatoria y comparación de tiempo constante.

No se guarda la contraseña original. Aunque el enunciado diga “encriptada”, el mecanismo correcto es un hash derivado, salado y no reversible; `scrypt` satisface mejor el objetivo que cifrar y poder descifrar.

Evidencia: `backend/src/autenticacion/seguridad.ts:6`, `autenticacion.service.ts:76`, `autenticacion.entities.ts:37`, `seguridad.spec.ts` y `backend/database/migrations-es/001_esquema_inicial.sql:34`.

Brecha: la interfaz valida composición y el backend devuelve `fortalezaContrasena`, pero el formulario no muestra en tiempo real “Débil / Intermedia / Fuerte”. Un evaluador puede interpretar que falta la clasificación visible.

Acción: compartir una clasificación equivalente en frontend, mostrar un medidor textual accesible y conservar al backend como autoridad final.

### R-10. Login, permisos y CAPTCHA

**Resultado: Cumple. Confianza: alta.**

El acceso contiene login con usuario o correo, CAPTCHA matemático de suma, desafío de uso único, respuesta almacenada como hash, vencimiento de cinco minutos, sesiones opacas revocables, roles, permisos y un guard backend que comprueba Bearer y permisos. La navegación se filtra en frontend, sin reemplazar el control del servidor.

Evidencia: `backend/src/autenticacion/autenticacion.controller.ts:13`, `autenticacion.service.ts:57`, `autenticacion.service.ts:121`, `autenticacion.service.ts:256`, `autenticacion.guard.ts`, `backend/database/migrations-es/004_autenticacion_sesiones.sql` y `frontend/src/features/admin/acceso/AccesoAdmin.tsx`.

Riesgo: falta limitación de frecuencia por IP/ruta. CAPTCHA y bloqueo de cuenta no reemplazan un rate limit para `login`, `captcha` y `recuperacion`.

### R-11. Tres intentos y bloqueo temporal

**Resultado: Cumple con observaciones. Confianza: media-alta.**

Para una cuenta válida, cada contraseña incorrecta incrementa `intentosFallidos`. En el tercer error se establece `bloqueadoHasta` a quince minutos, se responde HTTP 423 y se impide el acceso hasta que vence. Después del plazo se limpian los contadores; un login correcto también los reinicia.

Evidencia: `backend/src/autenticacion/autenticacion.service.ts:129`, `autenticacion.service.ts:136`, `autenticacion.service.ts:138`, `autenticacion.service.ts:140` y `autenticacion.entities.ts:40`.

Brechas:

- no hay prueba automatizada del recorrido 1.º, 2.º, 3.º intento, HTTP 423 y desbloqueo;
- el incremento es lectura-modificación-escritura, no una operación atómica; intentos simultáneos podrían perder incrementos;
- las cuentas inexistentes generan log, pero no pueden bloquearse por cuenta;
- un intento durante un bloqueo vigente devuelve 423, pero no añade un nuevo evento.

Acción: prueba de integración con reloj controlado y actualización atómica o transaccional del contador.

### R-12. Olvido y recuperación de contraseña

**Resultado: Cumple condicionado al entorno. Confianza: alta en código.**

El usuario solicita recuperación con correo o nombre. El sistema genera un token aleatorio, guarda solo su hash, lo envía por SMTP, vence en quince minutos y permite un uso. Al restablecer valida fortaleza, deriva la nueva contraseña, limpia el bloqueo, invalida el token, revoca sesiones anteriores y registra el evento. La respuesta es genérica para no revelar si la cuenta existe. En desarrollo puede devolver el código local; en producción no debe hacerlo.

Evidencia: `backend/src/autenticacion/autenticacion.service.ts:179`, `autenticacion.service.ts:232`, `correo-recuperacion.service.ts`, `frontend/src/features/admin/acceso/AccesoAdmin.tsx` y `docs/recuperacion-cuenta-gmail.md`.

Condición: producción debe definir correctamente `NODE_ENV=production` y `MAIL_*`. Sin SMTP, el sistema no filtra un código, pero el usuario tampoco recibirá recuperación.

### R-13. Log de acceso con usuario, IP, evento, browser, fecha y hora

**Resultado: Cumple con observaciones. Confianza: media-alta.**

`registros_acceso` contiene `usuario_id`, `usuario_intentado`, evento, `direccion_ip`, `navegador` y `fecha_evento` con `CURRENT_TIMESTAMP(3)`. Se registran `inicio_exitoso`, `inicio_fallido`, `cierre_sesion`, `bloqueo`, `recuperacion_solicitada` y `recuperacion_completada`. La IP se toma de Express y el browser de `User-Agent`.

Evidencia: `backend/database/migrations-es/001_esquema_inicial.sql:76`, `backend/src/autenticacion/autenticacion.entities.ts:87`, `autenticacion.types.ts:8`, el método `registrar` de `autenticacion.service.ts` y `autenticacion.service.ts:173`.

Brechas:

- la entidad TypeORM no declara `fechaEvento`; la base lo registra por defecto, pero no puede consultarse tipadamente desde esa entidad;
- no existe endpoint o pantalla para revisar/exportar la bitácora;
- no hay prueba automatizada de ingreso, salida y campos guardados;
- la salida se registra solo con logout explícito; cerrar la pestaña o vencer la sesión no genera salida;
- detrás de proxy, `request.ip` requiere configurar proxies de confianza para conservar la IP real sin aceptar encabezados falsificados.

El enunciado exige registrar, no mostrar la bitácora; por eso está implementado, aunque la evidencia de defensa es insuficiente.

### R-14. Funcionamiento desde dispositivo móvil

**Resultado: Cumple parcialmente. Confianza: media.**

Existe una base responsive importante:

- meta viewport correcto y zoom no deshabilitado;
- breakpoints para portada, acceso, paneles, formularios, tablas y reportes;
- entradas de acceso de 52 px y acciones principales de 44 px o más;
- `100dvh`/`100svh`, `safe-area-inset-bottom` y espacio bajo barras fijas;
- tablas que pasan a tarjetas o contenedores desplazables;
- gráfico y tabla de reportes con scroll interno;
- soporte para `prefers-reduced-motion`.

Evidencia: `frontend/index.html:6`, `frontend/src/styles/public/05-responsive.css`, `06-motion.css`, `frontend/src/features/admin/compartido/estilos/panel-admin.css:1099`, `registros.css:79`, `frontend/src/features/admin/modulos/ordenes/ordenes.css:26` y `reportes.css:57`.

Defecto probable de alta prioridad: la regla base móvil define cinco columnas, pero la propietaria recibe ocho módulos. Clientes, Técnicos, Usuarios, Ganancias y Reportes corrigen esto con `clients-shell`; Órdenes lo corrige con flex y scroll. Celulares no incorpora esa corrección y Pantallas redefine el menú a dos columnas dentro de una barra fija de 66 px. Algunas opciones pueden quedar en filas implícitas fuera del área visible, aunque `PanelAdmin` intente ajustar `scrollLeft`.

Tampoco se ejecutó en esta auditoría una prueba real a 320/375/390 px, landscape, zoom de texto y dispositivo táctil. El CSS responsive por sí solo no demuestra funcionamiento completo.

Acciones:

1. Unificar la navegación móvil con `grid-auto-flow: column`, columnas de al menos 82 px y `overflow-x: auto`.
2. Mantener cada opción en al menos 44 × 44 CSS px.
3. Probar 320, 375, 390, 768 y 1024 px, landscape y texto ampliado.
4. Confirmar que no haya scroll horizontal de página; el scroll interno intencional sí es válido.
5. Probar login, CRUD, gráfico, PDF y logout desde un teléfono real.

La revisión móvil siguió el checklist local `ui-ux-pro-max`: accesibilidad, objetivos táctiles, layout responsive, formularios, navegación y alternativa tabular del gráfico. Su buscador auxiliar no pudo ejecutarse porque Python no está instalado; se aplicó la referencia completa local sin inventar resultados de búsqueda.

## 4. Hallazgos transversales priorizados

### Alta prioridad

#### H-01. Navegación móvil inconsistente

Impacto: la propietaria puede no acceder a todos los módulos desde Celulares o Pantallas en un teléfono. Solución: una única regla compartida y prueba visual con ocho módulos.

#### H-02. Bloqueo sin prueba de integración ni actualización atómica

Impacto: el requisito existe, pero intentos concurrentes o una evaluación manual pueden revelar un comportamiento no demostrado. Solución: prueba con tres fallos, bloqueo, espera simulada, acceso posterior y verificación de bitácora; transacción o actualización atómica.

#### H-03. Falta limitación de frecuencia

Impacto: generación masiva de CAPTCHA, intentos distribuidos y abuso de recuperación. Solución: límites por IP y cuenta, conservando el bloqueo de tres intentos.

### Prioridad media

#### H-04. Fortaleza no visible durante el registro

Impacto: el usuario no sabe si la clave es débil, intermedia o fuerte antes de enviar. Solución: medidor textual accesible, no basado solo en color.

#### H-05. Bitácora no consultable

Impacto: demostrar usuario, IP, evento, browser, fecha y hora exige consultar MySQL manualmente. Solución: mapear `fechaEvento`, endpoint paginado protegido y tabla/exportación.

#### H-06. Recuperación depende del entorno

Impacto: `NODE_ENV` o SMTP incorrectos dejan al usuario sin recuperación. Solución: validación de configuración al arrancar producción y prueba de humo del correo.

## 5. Evidencia de validación ejecutada

- frontend `npm.cmd run build`: correcto;
- frontend `npm.cmd run lint`: correcto;
- backend `npm.cmd run build`: correcto;
- backend `npm.cmd run lint`: correcto;
- backend `npm.cmd run test`: 18 archivos y 55 pruebas correctas.

El build conserva un chunk diferido de Three.js de 588,58 kB. No impide la rúbrica, pero debe vigilarse en redes móviles lentas.

Las 55 pruebas no incluyen una prueba integral del servicio de autenticación para bloqueo, recuperación y log. Que la suite pase no demuestra aún esos recorridos.

## 6. Matriz mínima para cerrar la auditoría

| Prueba pendiente | Resultado esperado |
| --- | --- |
| Crear usuario con clave débil | Mostrar “Débil” y no guardar |
| Crear usuario con clave intermedia | Mostrar “Intermedia”; persistir hash y clasificación |
| Crear usuario con clave fuerte | Mostrar “Fuerte”; nunca persistir texto plano |
| Fallar login dos veces | Respuestas controladas y contador persistente |
| Fallar por tercera vez | HTTP 423, bloqueo a +15 min y evento `bloqueo` |
| Intentar durante el bloqueo | Acceso denegado |
| Intentar después del plazo | Acceso válido y contador limpio |
| Solicitar recuperación | Respuesta genérica y código enviado al correo |
| Usar código dos veces | Primer uso válido; segundo rechazado |
| Revisar bitácora | Usuario, IP, evento, browser y fecha presentes |
| Abrir como propietaria a 320/375/390 px | Los ocho módulos son alcanzables |
| Usar landscape y texto ampliado | Sin controles ocultos ni scroll horizontal de página |
| Descargar PDF en móvil | PDF válido con nombre correcto |
| Revisar gráfico en móvil | Leyenda legible, scroll y tabla equivalente |

## 7. Conclusión

Los catorce requisitos tienen implementación real. El núcleo —React, NestJS, CRUD con baja lógica, validación, PDF, gráfico, autenticación, permisos, CAPTCHA, bloqueo, recuperación y bitácora— existe.

La afirmación defendible hoy es: **cumplimiento funcional alto, pero no cierre total de evidencia**. Para afirmar 100 % con bajo riesgo académico deben corregirse la navegación móvil de Celulares/Pantallas, hacerse visible la clasificación de contraseña y añadirse pruebas y consulta de la bitácora de autenticación.
