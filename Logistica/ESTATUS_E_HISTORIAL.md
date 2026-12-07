# Estatus único, recepción e historial de Logística

## Instalar

En el proyecto **Portal RIM**, reemplaza estos tres archivos completos:

| Archivo | Tipo en Apps Script |
| --- | --- |
| Logistica | HTML |
| LogisticaServidor | Script |
| LogisticaItems | Script |

Guarda y publica una nueva versión de la implementación existente del Portal, manteniendo la URL y sus opciones de acceso. Cierra las pestañas antiguas y vuelve a entrar. No ejecutes una importación ni borres tablas. No hay activadores nuevos ni permisos OAuth adicionales. Los nuevos campos se guardan en los registros JSON existentes al confirmar cada recepción.

Esta entrega conserva la búsqueda local del catálogo. Para compartir específicamente lo ya cargado por Ventas, deben estar instalados también Portal.html y el PortalIntegrado.html de Ventas de la [entrega del catálogo compartido](CATALOGO_LOCAL_COMPARTIDO.md). Esta entrega no cambia PAM ni su frecuencia de sincronización.

## Uso

- La tabla tiene una sola columna **Estatus**; se quitaron Llegada y Días. La fecha ETA permanece como referencia. Un recibido ya no se calcula como retrasado ni suma en indicadores o ítems en tránsito.
- Las variantes de mayúsculas, espacios y acentos se presentan como un solo valor: **EN TRÁNSITO**, **RECIBIDO**, **RETENIDO EN ADUANA**, **CANCELADO** o **ANULADO**. Otros estados personalizados se conservan en mayúsculas. Las opciones equivalentes se agrupan también en Catálogos. Las nuevas ediciones se guardan normalizadas; no se borra el archivo original del Excel ni se reescriben masivamente las órdenes.
- Los pedidos que ya decían RECIBIDO permanecen en **Pedidos** con el check verde y la indicación **Por confirmar para historial**. Puedes terminar de registrar sus ítems y envío antes de confirmarlos. No se archivan automáticamente al instalar y sus unidades ya no suman como mercancía en camino.
- Primero guarda el estatus **RECIBIDO**. Solo entonces aparece el **check verde**: púlsalo y revisa la orden y pulsa **Confirmar recibido**. Cancelar deja todo igual. Al confirmarlo desaparece del seguimiento y pasa a **Historial**, con sus productos, costos y envío. La confirmación usa la misma cola de guardado en segundo plano, control de versiones e identificador de operación para reintentos sin duplicar.
- Cambiar el estatus de un pedido internacional a **RECIBIDO** no lo archiva automáticamente. Permanece en Pedidos y habilita el check para confirmar. El servidor también rechaza una confirmación si el estatus previamente guardado no era RECIBIDO.
- En **Historial → Detalles del pedido** puedes consultar y completar los ítems, cantidades, costos y envío de cada orden internacional, según los permisos de tu perfil. Los cancelados y anulados también se consultan en el historial. Cambiar un internacional de nuevo a EN TRÁNSITO desde Seguimiento lo devuelve a pedidos y a los totales correspondientes.
- Los nacionales que llegan desde Compras con estatus EN TRÁNSITO tampoco muestran el check. Su estado se gestiona en Compras. Las recepciones nacionales confirmadas con una versión anterior conservan su instantánea histórica; esta corrección no las borra. Sus costos/envío siguen gestionados en Compras como antes; el editor de importaciones sigue reservado a órdenes internacionales.
- Compras y supervisores con perfil operador/administrador pueden confirmar recepciones. Consulta puede observar el historial. Los costos continúan condicionados al permiso independiente de costos de importación.

La navegación seleccionada ahora usa azul de mayor contraste; tablas con cabeceras más marcadas, filas alternadas, foco visible y acciones de recepción verdes. Se mantiene la estética azul del Portal.

## Verificación

Pruebas con datos simulados: estatus sin duplicados, recibido con ETA vencida sin retraso, recibidos anteriores pendientes de confirmación, recepción por check o cambio de estatus, cancelar confirmación, conservación de detalle y envío, exclusión de las unidades recibidas, historial nacional persistente, permisos, versiones concurrentes y reintentos después de fallos de escritura. Pruebas de navegador de escritorio y móvil, importación conciliada, finanzas y catálogo local de 11.000 productos.

Los archivos están preparados para instalar. No se ha publicado una implementación ni modificado tu hoja real desde estas pruebas.
