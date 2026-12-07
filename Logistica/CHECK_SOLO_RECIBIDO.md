# Check de confirmación únicamente para RECIBIDO

En Portal RIM reemplaza completos **Logistica.html** (HTML) y **LogisticaServidor.gs** (Script). Publica una nueva versión de la implementación existente, conservando su URL, y vuelve a entrar cerrando las pestañas antiguas. No hace falta reimportar datos ni cambiar permisos o activadores.

El flujo es ahora:

1. En Seguimiento, selecciona RECIBIDO y guarda.
2. El pedido permanece en Pedidos y aparece su check verde. EN TRÁNSITO, POR ENVIAR y los demás estatus no tienen ese botón.
3. Pulsa el check y confirma para moverlo al historial, conservando los ítems y el envío.

El servidor rechaza una confirmación si el estatus guardado previamente no era RECIBIDO, incluso si la envía una pestaña con la interfaz anterior. Las órdenes ya confirmadas conservan su historial. Los recibidos pendientes no suman como mercancía en camino.

Pruebas: botón ausente en tránsito, habilitación al guardar RECIBIDO sin archivar automáticamente, confirmación posterior, conservación de los detalles, permisos y rechazo de la confirmación directa desde tránsito; regresión del Portal, importación e ítems.
