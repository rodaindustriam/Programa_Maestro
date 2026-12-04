# Salir de una precarga bloqueada y comprobar el servicio

Las pantallas muestran una precarga que espera confirmaciones de los módulos. El mensaje de carga no identifica por sí solo la causa: cuota de Google, bloqueo, acceso de la implementación, autorización pendiente o errores de los módulos.

## Instalar

En el proyecto **Portal RIM**, reemplaza solamente:

1. **HTML `Portal`** por `Portal.html`.
2. **Script `ConexionModulos`** por `ConexionModulos.gs`.

Guarda y publica una **nueva versión de la implementación existente**, conservando la URL y sus propiedades. Esta actualización no cambia los archivos de Ventas, Compras ni PAM, ni requiere importar datos. Mantén Ejecutar como propietario y el acceso Cualquier usuario requerido por la conexión firmada entre servidores. Si Google bloquea la publicación por cuota/autorización, conserva el mensaje real: el código de la página no puede quitar ese límite.

## Uso

En la pantalla del engranaje aparecen dos acciones:

- **Entrar al Portal**: disponible desde el inicio de la precarga, una vez que la sesión central ya está validada. Pausa las consultas y reaperturas automáticas de esa precarga y habilita la navegación. Conserva los marcos existentes y no da por cargados los datos pendientes. Una respuesta de apertura antigua no puede reemplazar una interfaz después de pausar. Las consultas propias que ya ejecuten los módulos son independientes de esta pausa.
- **Verificar conexión**: para Administración, ejecuta una prueba del servicio y muestra el resultado en la propia pantalla. También está disponible al pie del inicio del Portal.

Después de entrar, abre el módulo que quieres probar y utiliza **Reabrir**. Esta acción reabre únicamente ese módulo y no vuelve a bloquear el Portal con la precarga global. Las confirmaciones reales se consultan de forma limitada en segundo plano. La sesión y los permisos siguen verificándose en los servidores de cada módulo.

Copia el texto del diagnóstico para continuar investigando:

| Resultado | Qué comprueba |
| --- | --- |
| `PORTAL_CUOTA` | Google emitió una excepción de límite de servicio durante la prueba. |
| `PORTAL_BLOQUEO` | El bloqueo no quedó disponible en la comprobación; repetir permite ver si persiste. |
| `PORTAL_CONCURRENCIA` | Google informó demasiadas ejecuciones simultáneas. |
| `PORTAL_HTTP_…` | La petición no recibió el HTTP 200 esperado. |
| `PORTAL_RESPUESTA_HTML` | La petición del servidor recibió una página en lugar del JSON del endpoint. |
| `PORTAL_ACCESIBLE` | La petición externa llegó al endpoint y este rechazó correctamente una petición sin firma. |

El diagnóstico **no mide la cuota restante, no valida los secretos de los módulos y no garantiza la lectura de sus hojas**. Si la sesión se puede validar pero la prueba falla, su resultado orienta la siguiente comprobación. Si la validación central falla antes de iniciar el diagnóstico, la pantalla muestra el error recibido por esa llamada. Cuando el problema está dentro del módulo, hace falta su error de ejecución o el diagnóstico firmado proporcionado anteriormente.

La respuesta pública de `doPost` conserva categorías cerradas para cuotas, concurrencia y bloqueos en lugar de confundirlas siempre con un enlace inválido; no entrega texto arbitrario de excepciones, claves, correos, tokens ni datos de negocio.

## Verificación

Pruebas con servicios simulados: entrada desde precarga sin confirmaciones, diagnóstico de cuota, estados que siguen pendientes, reapertura de un solo módulo, rechazo de respuestas antiguas, móvil, sesión y permisos, recuperación automática existente y salida por PAM. No se verificó la causa ni se modificó la implementación real desde este entorno.
