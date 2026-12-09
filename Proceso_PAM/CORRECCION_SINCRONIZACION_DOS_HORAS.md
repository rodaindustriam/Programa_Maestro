# PAM: una sincronización cada dos horas, sin activador de cinco minutos

## Fallo identificado

`pamCompletarContactos_` era una tarea auxiliar cada cinco minutos para completar nombres y teléfonos. La tarea horaria marcaba `PAM_SYNC_SOLICITADA=SI` antes de descargar y solo borraba la marca si tenía éxito. Al fallar por cuota, esa marca persistía y la tarea auxiliar volvía a intentar descargar la lista completa cada cinco minutos. Eso coincide con la cadena de llamadas de la captura: `pamCompletarContactos_ → pamSincronizacionHoraria_ → pamSincronizarClientes_`.

Además, la descarga de leads copiaba la marca de contacto completado, pero la siguiente asignación volvía a ponerla en falso para todos los leads con contacto o empresa. Eso provocaba solicitudes repetidas para fichas que ya estaban guardadas. Ambos defectos están corregidos.

El número de leads no equivale automáticamente al número de llamadas: las listas se descargan por páginas y etapas; las fichas de contactos/empresas sí pueden requerir llamadas individuales. Cambiar solo el horario, dejando activa la tarea auxiliar y la marca de reintento, no bastaba.

## Detener las llamadas antiguas ahora

En **Apps Script de PAM → Activadores (icono de reloj)**, elimina los activadores que ejecutan **pamCompletarContactos_** y **pamSincronizacionHoraria_**. No elimines tareas de otros procesos. Esto se puede hacer antes de copiar archivos y no requiere que la cuota de UrlFetch esté disponible.

## Instalar la corrección

1. En el proyecto **Proceso PAM**, sustituye **Script SincronizacionPAM**, **Script Kommo** y **HTML PAM** por los archivos adjuntos. Conserva los nombres y el resto del proyecto.
2. Guarda. Desde el editor, con la cuenta propietaria, ejecuta **configurarSincronizacionCadaDosHorasPAM**. Si Google pide autorización, complétala. El manifiesto debe conservar `script.scriptapp`, además de los permisos ya utilizados por PAM.
3. Revisa Activadores: debe quedar **una sola tarea de esta integración**, `pamSincronizacionProgramada_`, cada **2 horas**. Las demás tareas ajenas a esta integración se conservan. Si un activador pertenece a otra cuenta, debe eliminarlo esa cuenta; la función solo puede administrar los activadores visibles de quien la ejecuta.
4. Publica una nueva versión de la implementación existente de PAM, con su misma URL. Esto aplica la corrección al botón y a la interfaz del equipo. Los activadores de tiempo usan el código guardado del proyecto.
5. La configuración no consulta Kommo ni consume UrlFetch; tampoco restablece una cuota agotada. Cuando la cuota esté disponible, puedes pulsar **Sincronizar con Kommo** para actualizar de inmediato.

No cambies los IDs del libro, los secretos, las URLs ni los datos importados. No se crean tablas nuevas para este cambio.

## Comportamiento resultante

- **Automático:** cada dos horas, aproximadamente según el horario de Google. Una guarda compartida evita repetir la descarga por activadores antiguos o duplicados dentro del periodo, incluso después de un fallo. Se admite un margen de un minuto por variaciones del horario de los activadores.
- **Contactos:** se completan durante esa misma ejecución, solamente si siguen pendientes. Se reutilizan las fichas locales cuando sus vínculos de contacto/empresa no cambiaron. Las tandas y el tiempo de trabajo están limitados; lo pendiente se conserva para una sincronización posterior, sin una tarea adicional cada cinco minutos. Esta mejora no añade detección automática independiente de cambios de teléfono dentro de contactos ya completados.
- **Botón manual:** conserva la actualización inmediata sin esperar al periodo automático, incluyendo los contactos pendientes dentro del límite de ejecución. No se inicia otra descarga en paralelo. Si hay una en curso, puedes repetir la acción al terminar, sin que se deje una cola automática de cinco minutos.
- **Errores:** no provocan una descarga nueva cinco minutos después. El siguiente intento automático corresponde al periodo programado. La cuota agotada en español se informa como `KOMMO_CUOTA_GOOGLE`. La copia local anterior se conserva.
- **Compatibilidad:** `pamCompletarContactos_` queda inerte, sin ninguna petición HTTP, aunque sobreviva un activador antiguo. `pamSincronizacionHoraria_` y `configurarSincronizacionHorariaPAM` delegan al funcionamiento nuevo de dos horas para no reinstalar la configuración anterior por accidente.
- **Trabajo interno:** registrar piezas, tomar solicitudes, cotizar y actualizar el tablero siguen usando la copia local. El sondeo ligero entre usuarios no es una descarga de los 600 leads de Kommo.
- **Ya disponible:** el pase real a Kommo conserva su comportamiento inmediato y sus verificaciones; no se retrasa dos horas. También consume solicitudes externas y necesita cuota disponible.

## Verificación realizada

Pruebas con Google, Sheets y Kommo simulados: instalación repetible de un solo activador de dos horas sin HTTP; tarea antigua inerte incluso con marca de descarga pendiente; fallo de cuota sin reintento a los cinco minutos; siguiente intento automático después del periodo; contactos completados conservados; consulta únicamente de la ficha nueva; botón manual inmediato; trabajo local y pase real existentes.

La corrección está preparada en código. Los activadores y la implementación de producción cambian al ejecutar los pasos anteriores; este entorno no los modificó directamente.
