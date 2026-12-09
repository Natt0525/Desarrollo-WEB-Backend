# Plan de implementación

Este documento organiza las etapas confirmadas para construir, integrar y entregar la aplicación.

## Orden para retomar

1. Resolver los hallazgos altos A-01, A-02 y A-03 de `auditoria-seguridad-2026-12-08.md`.
2. Preparar Docker para frontend, backend y sus dependencias de ejecución.
3. Preparar una implementación de Kubernetes para la etapa 4.
4. Validar el despliegue y documentar las direcciones definitivas.

El módulo de Órdenes de reparación y su prueba integral contra `bdtecnico2` están completados. Antes de preparar el despliegue se deben resolver los hallazgos altos de la auditoría.

## Orden anterior completado

1. Implementar el módulo de Órdenes de reparación con recepción, búsqueda y seguimiento.
2. Realizar pruebas integrales con frontend, API y base de datos.
3. Preparar Docker y una implementación de Kubernetes para la etapa 4.

La recuperación por correo mediante Gmail y el módulo administrativo de Usuarios quedaron completados antes de iniciar estas pruebas. El envío real por Gmail SMTP ya fue verificado localmente; cada entorno debe cargar sus propias credenciales según `recuperacion-cuenta-gmail.md`.

La recomendación anterior de construir Órdenes ya fue completada y se conserva como referencia histórica.

Nota histórica: la recomendación anterior de construir Órdenes ya fue completada y queda reemplazada por el orden actualizado de este documento.

## Etapa 1: frontend funcional

Estado: completada.

- Portada pública adaptable y experiencia visual de ZION TECH basada en un flujo real de diagnóstico y reparación.
- Estación fotográfica de cuatro etapas con controles accesibles, recorrido automático y soporte para movimiento reducido.
- Catálogo público de celulares de medio uso con equipos disponibles y reservados, orden por disponibilidad y consulta por WhatsApp.
- Catálogo público de pantallas con búsqueda por modelo o código, filtros por tecnología, stock, compatibilidad y consulta por WhatsApp.
- Acceso visible al área administrativa con autenticación persistente.
- Panel privado enfocado actualmente en los módulos de celulares y pantallas.
- Formularios, búsqueda, filtros, validaciones y venta persistente con comprobante imprimible.
- Revisión visual en distintos tamaños de pantalla, análisis estático y compilación de producción.

## Etapa 2: backend y persistencia

Estado: completada.

- Modelar la base de datos MySQL. Completado.
- Configurar la conexión de NestJS con la base de datos. Completado.
- Implementar módulos, servicios y controladores en NestJS. Clientes, Técnicos, Celulares, Pantallas, Ganancias, Ventas, Reportes y Órdenes completados.
- Conectar clientes, órdenes, trabajos, presupuestos, inventarios, ventas, pagos y comisiones. Completado.
- Almacenar fotografías y comprobantes de forma segura. Completado, incluidas fotografías privadas de órdenes servidas únicamente por endpoints autenticados.
- Reemplazar los datos temporales del frontend por llamadas a la API. Completado para los dominios administrativos implementados.
- Documentar la API con Swagger o Scalar. Completado con Swagger en `/documentacion` y especificaciones JSON/YAML.

## Etapa 3: autenticación y seguridad

Estado: implementación funcional completada; endurecimiento previo a producción pendiente.

- Usuarios, roles y permisos para propietaria, editor, redactor y técnicos, con creación, listado y cambio de estado desde el panel.
- Contraseñas derivadas con `scrypt` y clasificación de fortaleza.
- CAPTCHA, máximo de tres intentos y bloqueo temporal de 15 minutos.
- Recuperación con código temporal y revocación de sesiones anteriores.
- Bitácora de accesos y salidas con usuario, IP, navegador, fecha y hora.

## Etapa 4: entrega y despliegue

Estado: pendiente.

- Ejecutar pruebas integrales con frontend, API y base de datos. Completado para el módulo de Órdenes; evidencia en `pruebas/`.
- Preparar Docker y una implementación de Kubernetes.
- Crear el repositorio Git cuando se autorice y publicar la aplicación.
- Registrar en la documentación las direcciones definitivas de código y despliegue.
