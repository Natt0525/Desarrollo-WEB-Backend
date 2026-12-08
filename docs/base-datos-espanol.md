# Base de datos en español

Este documento identifica la función de las tablas preparadas para `bdtecnico2`.

## Seguridad y usuarios

| Tabla | Función |
| --- | --- |
| `migraciones_esquema` | Registra las versiones aplicadas al esquema. |
| `usuarios` | Almacena cuentas, contraseña cifrada, bloqueos y estado. |
| `roles` | Define los tipos de acceso. |
| `permisos` | Define las acciones autorizadas. |
| `usuarios_roles` | Relaciona usuarios con roles. |
| `roles_permisos` | Relaciona roles con permisos. |
| `tokens_restablecimiento_contrasena` | Gestiona solicitudes de recuperación. |
| `registros_acceso` | Registra ingresos, salidas, bloqueos y recuperaciones. |

## Taller

| Tabla | Función |
| --- | --- |
| `clientes` | Datos de contacto y modelo de celular opcional de los clientes. |
| `tecnicos` | Datos laborales de los técnicos. |
| `ordenes_reparacion` | Recepción y seguimiento general de los equipos. |
| `fotos_ordenes_reparacion` | Rutas y metadatos de fotografías de las órdenes. |
| `trabajos_reparacion` | Trabajos asignados dentro de cada orden. |
| `presupuestos` | Versiones de precios presentadas al cliente. |
| `items_presupuesto` | Detalle de cada presupuesto. |
| `respuestas_presupuesto` | Aprobación, rechazo o solicitud de cambio. |
| `pagos_reparacion` | Anticipos, pagos y reembolsos de reparaciones. |
| `comisiones_tecnicos` | Comisión fija del técnico por trabajo. |

## Inventario y ventas

| Tabla | Función |
| --- | --- |
| `proveedores` | Datos privados de proveedores. |
| `celulares_usados` | Inventario de celulares por unidad e IMEI. |
| `revisiones_celulares_usados` | Estado del vidrio, pantalla y batería. |
| `fotos_celulares_usados` | Rutas y metadatos de hasta cinco fotos públicas o privadas. |
| `pantallas` | Inventario y stock de pantallas. |
| `compatibilidades_pantallas` | Modelos compatibles con cada pantalla. |
| `fotos_pantallas` | Rutas y metadatos de fotografías de pantallas. |
| `ventas` | Cabecera de cada venta. |
| `items_venta` | Celulares o pantallas incluidos en una venta. |
| `pagos_venta` | Pagos asociados a una venta. |
| `movimientos_inventario` | Historial de entradas, ventas, devoluciones y correcciones. |

El archivo ejecutable es `backend/database/migrations-es/001_esquema_inicial.sql`. Se aplicó en `bdtecnico2` y no modifica ni elimina `bdtecnico`.

## Migración 003

Mientras la autenticación está pendiente, `creado_por_usuario_id` y `recibido_por_usuario_id` admiten valores nulos. Las órdenes, trabajos, pagos y comisiones ya se gestionan desde el módulo Ganancias.

## Migración 004

La autenticación incorpora `sesiones_usuario`, con tokens almacenados únicamente como hash, vencimiento y revocación, y `desafios_captcha`, con respuestas cifradas, uso único y cinco minutos de vigencia.
