# Plan de implementación

Este documento organiza las etapas confirmadas para construir, integrar y entregar la aplicación.

## Orden para retomar

Orden recomendado después del punto de retomada registrado en [progress.md](progress.md). Estas tareas están pendientes; esta lista no indica que se hayan implementado.

1. Implementar los dominios restantes de la etapa 2 y conectar Ganancias a datos persistentes de trabajos, pagos y comisiones.
2. Conectar los catálogos públicos a datos reales mediante respuestas que excluyan IMEI, costos, proveedores y fotografías internas; actualmente usan archivos de datos de demostración.
3. Completar autenticación y seguridad según la etapa 3 antes de publicar la administración.
4. Completar comprobantes, reporte PDF, gráfico estadístico y documentación de API; luego realizar las pruebas integrales y la entrega de la etapa 4.

Próxima implementación recomendada: implementar los dominios persistentes que necesita Ganancias y conectar su frontend con trabajos, pagos y comisiones. Actualizar [progress.md](progress.md) y esta lista al completar cada tarea.

## Etapa 1: frontend funcional

Estado: completada.

- Portada pública adaptable y experiencia visual de ZION TECH basada en un flujo real de diagnóstico y reparación.
- Estación fotográfica de cuatro etapas con controles accesibles, recorrido automático y soporte para movimiento reducido.
- Catálogo público de celulares de medio uso con equipos disponibles y reservados, orden por disponibilidad y consulta por WhatsApp.
- Catálogo público de pantallas con búsqueda por modelo o código, filtros por tecnología, stock, compatibilidad y consulta por WhatsApp.
- Acceso visible al área administrativa y pantalla de login demostrativa.
- Panel privado enfocado actualmente en los módulos de celulares y pantallas.
- Formularios, búsqueda, filtros, validaciones y venta temporal durante la sesión.
- Revisión visual en distintos tamaños de pantalla, análisis estático y compilación de producción.

## Etapa 2: backend y persistencia

Estado: en curso.

- Modelar la base de datos MySQL. Completado.
- Configurar la conexión de NestJS con la base de datos. Completado.
- Implementar módulos, servicios y controladores en NestJS. Clientes, Técnicos, Celulares y Pantallas completados; los demás dominios continúan pendientes.
- Conectar clientes, órdenes, trabajos, presupuestos, inventarios, ventas, pagos y comisiones.
- Almacenar fotografías y comprobantes de forma segura. Fotografías de celulares y pantallas completadas; comprobantes pendientes.
- Reemplazar los datos temporales del frontend por llamadas a la API. Celulares, Pantallas, Clientes y Técnicos completados; Ganancias continúa pendiente.
- Documentar la API con Swagger o Scalar.

## Etapa 3: autenticación y seguridad

Estado: pendiente.

- Crear usuarios, roles y permisos para propietaria y técnicos.
- Cifrar contraseñas y medir su fortaleza.
- Incorporar CAPTCHA, máximo de tres intentos y bloqueo temporal.
- Implementar recuperación de contraseña.
- Registrar accesos y salidas con usuario, IP, navegador, fecha y hora.

## Etapa 4: entrega y despliegue

Estado: pendiente.

- Ejecutar pruebas integrales con frontend, API y base de datos.
- Preparar Docker y una implementación de Kubernetes.
- Crear el repositorio Git cuando se autorice y publicar la aplicación.
- Registrar en la documentación las direcciones definitivas de código y despliegue.
