# Progreso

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
- Celulares, Pantallas, Clientes y Técnicos cargan y actualizan datos mediante la API NestJS; Ganancias todavía mantiene estado temporal.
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
