# Recuperación de cuenta por Gmail

El backend puede enviar códigos de recuperación mediante Gmail SMTP. El código vence en 15 minutos, se guarda únicamente como hash y deja de ser válido después de utilizarse.

## Preparar la cuenta de Gmail

1. Utilizar una cuenta exclusiva del negocio, por ejemplo `ziontech@gmail.com`.
2. Activar la verificación en dos pasos de Google.
3. Abrir la sección **Contraseñas de aplicaciones** de la cuenta de Google.
4. Crear una contraseña para `ZION TECH` y copiar los 16 caracteres que muestra Google.
5. No usar la contraseña normal de Gmail y no guardar la contraseña de aplicación en archivos versionados.

Google exige la verificación en dos pasos para crear contraseñas de aplicación: <https://support.google.com/accounts/answer/185833>.

## Configurar el backend

Agregar al archivo local `backend/.env`:

```dotenv
NODE_ENV=development
BOOTSTRAP_TOKEN=secreto_aleatorio_de_32_o_mas_caracteres
ALLOW_LOCAL_RECOVERY_CODE=false
MAIL_ENABLED=true
MAIL_HOST=smtp.gmail.com
MAIL_PORT=465
MAIL_SECURE=true
MAIL_USER=cuenta@gmail.com
MAIL_PASSWORD=contraseña_de_aplicacion_de_16_caracteres
MAIL_FROM=cuenta@gmail.com
```

`BOOTSTRAP_TOKEN` autoriza exclusivamente la creación de la primera cuenta propietaria. Debe generarse fuera del repositorio, tener al menos 32 caracteres y escribirse también en el campo **Secreto de configuración inicial** de la primera apertura. Una vez creada la cuenta, el endpoint rechaza nuevas configuraciones aunque el secreto siga presente.

`backend/.env` permanece fuera de Git. `backend/.env.example` contiene únicamente valores de muestra.

`MAIL_USER` y `MAIL_FROM` identifican la cuenta que envía los mensajes. El código se entrega al correo registrado en la cuenta del usuario que solicita la recuperación; no es necesario que ambas direcciones sean iguales.

Después de guardar las variables, reiniciar el backend. Si `MAIL_ENABLED=true` y faltan las credenciales, el backend rechazará el arranque para evitar una recuperación configurada a medias.

## Comprobar el flujo

1. Confirmar que la cuenta administrativa tenga un correo válido registrado.
2. Abrir **¿Olvidaste tu contraseña?**.
3. Escribir el correo o nombre de usuario y pulsar **Enviar código al correo**.
4. Revisar la bandeja de entrada y correo no deseado.
5. Copiar el código, definir una contraseña nueva e ingresar nuevamente.
6. Confirmar que las sesiones anteriores hayan sido revocadas.

La respuesta de la API siempre es genérica para no revelar si un usuario o correo existe. El código local está desactivado por defecto. Para probar sin Gmail se debe establecer conscientemente `ALLOW_LOCAL_RECOVERY_CODE=true` y mantener `NODE_ENV=development` o `test`. En producción esa combinación impide que el backend arranque y el correo debe estar habilitado.

El consumo del código se realiza dentro de una transacción con bloqueo: contraseña, uso del token, revocación de sesiones y bitácora se confirman juntos. Dos solicitudes simultáneas no pueden reutilizar el mismo código.

## Verificación local confirmada

Se comprobó la autenticación con Gmail SMTP mediante contraseña de aplicación y una solicitud real de recuperación. La API respondió `201` y el backend confirmó el envío al correo registrado, mostrado de forma enmascarada en el registro. Las credenciales utilizadas permanecen únicamente en el `.env` local.

## Límites

Una cuenta personal de Gmail está pensada para un volumen pequeño y limita el envío diario. Es suficiente para recuperación de cuentas de un taller con pocos usuarios, pero una publicación con mayor volumen debería migrar a un proveedor de correo transaccional.
