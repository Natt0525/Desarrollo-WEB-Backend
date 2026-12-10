# Auditoría de seguridad — 8 de diciembre de 2026

## Alcance y resultado

Se revisaron la autenticación, autorización, exposición de datos, carga y entrega de archivos, configuración HTTP, persistencia de sesión, consultas a base de datos y dependencias de producción del frontend y backend.

La aplicación tiene una base sólida: permisos declarativos en los dominios privados, consultas parametrizadas, `synchronize: false`, validación de esquema, sesiones revocables almacenadas como hash, fotografías de órdenes fuera de la carpeta pública y validación de firma/tamaño para imágenes. Los catálogos públicos proyectan campos permitidos y no exponen IMEI, costos, proveedores ni fotografías privadas.

`npm audit --omit=dev` informó 0 vulnerabilidades conocidas en las dependencias de producción de ambos proyectos. Compilación y lint pasan en ambos proyectos; el backend completa 55 pruebas en 18 archivos.

## Decisión sobre el CAPTCHA

### R-01 — CAPTCHA matemático predecible

Estado: aceptado temporalmente por decisión del proyecto.

Se conserva el desafío aritmético propio, con identificador aleatorio, vencimiento de cinco minutos y uso único. Es suficiente para el flujo local solicitado, aunque ofrece menos resistencia frente a automatización que un proveedor especializado. El riesgo debe compensarse con el rate limiting pendiente del hallazgo A-03.

## Hallazgos pendientes

### A-01 — Alta — Apropiación de la configuración inicial

Estado posterior: corregido el 10 de diciembre de 2026.

`POST /autenticacion/configurar-propietario` acepta la primera cuenta desde cualquier origen autorizado mientras la tabla de usuarios esté vacía. La comprobación `count() === 0` y la creación no son una única operación atómica. Si una instancia nueva queda expuesta antes de ser inicializada, un tercero podría crear la cuenta propietaria o dos solicitudes concurrentes podrían competir.

Recomendación: exigir un token de bootstrap de un solo uso cargado por secreto de despliegue, limitar temporalmente el endpoint a una red administrativa y efectuar la creación dentro de una transacción/bloqueo. Deshabilitar definitivamente el bootstrap después del alta.

Seguimiento: `BOOTSTRAP_TOKEN` es obligatorio para el alta, se compara sin depender del tiempo del texto original y no tiene valor por defecto. La transacción bloquea el rol propietario antes de comprobar la tabla de usuarios, por lo que solicitudes concurrentes crean exactamente una cuenta. Después del alta, la comprobación de usuarios deshabilita funcionalmente el endpoint.

### A-02 — Alta — Código de recuperación expuesto si el entorno no se declara como producción

Estado posterior: corregido el 10 de diciembre de 2026.

Cuando Gmail no está configurado, el backend devuelve el código de recuperación si `NODE_ENV !== 'production'`. Como `.env.example` no obliga a declarar `NODE_ENV`, un despliegue mal configurado podría comportarse como desarrollo y entregar el código en la respuesta.

Recomendación: usar una variable explícita `ALLOW_LOCAL_RECOVERY_CODE=false`, con valor seguro por defecto, y permitirla únicamente en desarrollo. En producción, abortar el arranque si el correo requerido no está configurado.

Seguimiento: `ALLOW_LOCAL_RECOVERY_CODE` vale `false` por defecto y solo permite devolver el código cuando se habilita explícitamente fuera de producción. El arranque rechaza la opción en producción y también rechaza producción sin correo habilitado. El consumo del código quedó además protegido con transacción y bloqueo de fila para impedir reutilización concurrente.

### A-03 — Alta — Endpoints sensibles sin limitación de frecuencia

Estado posterior: corregido en la capa NestJS; pendiente complementar el ingress si se despliegan varias réplicas.

No existe throttling en login, configuración inicial, solicitud de recuperación ni restablecimiento. El CAPTCHA de suma reduce de forma limitada la automatización, pero no sustituye límites por IP/cuenta y los demás endpoints permanecen expuestos a abuso.

Recomendación: añadir límites diferenciados y observabilidad, por ejemplo por IP y nombre de cuenta, con límites más estrictos para recuperación y bootstrap. Aplicar el límite en el proxy y en NestJS.

Seguimiento: CAPTCHA, login, configuración inicial, recuperación y restablecimiento tienen límites por IP y por cuenta/token, respuestas 429 y encabezados de reintento. La confianza en proxies está desactivada por defecto y requiere `TRUST_PROXY_HOPS`. La implementación usa el almacenamiento en memoria oficial; Docker/Kubernetes deberá aplicar el límite compartido en ingress o configurar un almacén común si se ejecuta más de una réplica.

### A-04 — Media — Token Bearer accesible desde JavaScript

El token de sesión se guarda en `localStorage` o `sessionStorage`. Una vulnerabilidad XSS permitiría extraerlo y reutilizarlo hasta su vencimiento o revocación.

Recomendación: migrar la sesión a una cookie `HttpOnly`, `Secure` y `SameSite`, añadir protección CSRF para operaciones de escritura y conservar expiración/revocación en servidor.

### A-05 — Media — Faltan cabeceras de endurecimiento y una CSP explícita

El arranque configura CORS, pero no establece Helmet/CSP, HSTS ni `frame-ancestors`. Tampoco desactiva de forma visible `X-Powered-By`.

Recomendación: definir cabeceras en el proxy o NestJS y construir una CSP mínima compatible con `https://challenges.cloudflare.com`, verificándola primero en modo de reporte.

### A-06 — Baja — El health check revela detalles del motor

`GET /health/database` es público y responde el nombre de la base y la versión exacta del servidor. Es útil localmente, pero amplía la información disponible para reconocimiento externo.

Recomendación: devolver públicamente solo disponibilidad y reservar nombre/versión para métricas internas autenticadas.

### A-07 — Baja — Diferencias de respuesta facilitan enumeración y bloqueo dirigido

Un usuario válido con contraseña incorrecta recibe los intentos restantes y puede llegar a `423`, mientras un usuario inexistente recibe una respuesta genérica. Esto permite distinguir cuentas y provocar bloqueos dirigidos.

Recomendación: unificar respuestas y tiempos observables, registrar el detalle únicamente en servidor y combinar bloqueo progresivo con rate limiting para reducir denegación de servicio contra cuentas conocidas.

## Orden recomendado antes de producción

1. Añadir cabeceras/CSP y reducir la información del health check.
2. Diseñar la migración de Bearer en almacenamiento web a cookie segura.
3. Completar el límite distribuido de A-03 en ingress cuando existan varias réplicas.
4. Ejecutar pruebas de abuso, autorización por rol, recuperación y sesión en el entorno de despliegue.
