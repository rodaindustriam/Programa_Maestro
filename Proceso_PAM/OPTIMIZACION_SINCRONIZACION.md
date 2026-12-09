# PAM: trabajo local rápido y sincronización independiente

## Qué causaba la espera

El tablero recorría los embudos y estados de Kommo al actualizarse. Registrar piezas también consultaba el cliente remoto; las escrituras buscaban fichas, operaciones y eventos leyendo tablas completas. La pantalla esperaba esas respuestas antes de dejar continuar. Varias ventanas multiplicaban las consultas.

Esta actualización separa el trabajo local de PAM de la sincronización del CRM. No migra el sistema a SQL ni cambia su autenticación.

## Instalar en el proyecto Proceso PAM

1. Actualiza **Código.gs**, **Kommo.gs**, **KommoReal.gs**, **PerfilesDemo.gs** y **PAM.html**.
2. Crea una **secuencia de comandos llamada SincronizacionPAM** y pega `SincronizacionPAM.gs`. No es un HTML.
3. En el manifiesto `appsscript.json`, agrega a `oauthScopes` este permiso si no existe:

   ```text
   https://www.googleapis.com/auth/script.scriptapp
   ```

   Conserva los demás permisos, el servicio avanzado Sheets, el identificador `Sheets` y los ajustes de implementación que ya funcionan. **No reemplaces el manifiesto de producción por el archivo completo del respaldo**, porque su ajuste inicial de acceso puede ser distinto del que utilizas con el equipo.
4. Guarda todos los archivos. Desde el editor, con la cuenta propietaria, ejecuta **configurarSincronizacionCadaDosHorasPAM** y autoriza los permisos de Google. El permiso nuevo permite crear los activadores; no es una nueva autorización para cada vendedora.
5. Esa función elimina los activadores antiguos de sincronización horaria y contactos cada cinco minutos, y crea uno solo: **pamSincronizacionProgramada_ cada dos horas**. Conserva otros activadores. No descarga datos al configurarla, para poder aplicarla incluso con UrlFetch agotado. Para descargar de inmediato usa el botón manual cuando la cuota esté disponible.
6. Publica una **nueva versión de la implementación existente de PAM**, con la misma URL y sus actuales ajustes de ejecución y acceso. En el Portal pulsa **Reabrir** en PAM.

No se cambian Portal, Ventas ni Compras. Conserva los archivos de seguridad, conexión del Portal, publicación de productos, propiedades, credenciales y el mapa de Kommo.

La primera sincronización puede tardar: es una operación de preparación, separada del trabajo diario. Los nombres del lead y su asignación se incorporan primero. Si hay muchos contactos/empresas, sus nombres y teléfonos se completan en segundo plano, en tandas limitadas; se muestra el número pendiente. Los datos previos se conservan mientras se renuevan.

## Funcionamiento para el equipo

- **Registrar piezas, tomar solicitudes y guardar cotizaciones:** validan el cliente sincronizado y los permisos del servidor, sin solicitudes HTTP a Kommo.
- **Guardar:** cierra el formulario inmediatamente después de conservar el envío en el navegador. Se muestra en la lista de envíos mientras el servidor lo confirma. Puedes trabajar con otro cliente; no se marca como guardado antes de recibir confirmación.
- **Cambios internos entre personas:** el sondeo se activa con interacción real y consulta cada **15 segundos** mientras PAM está visible y hubo actividad en el último minuto. Las acciones adelantan una comprobación agrupada, con mínimo de cinco segundos entre consultas. Se detiene por inactividad o al ocultar PAM. Sólo descarga el tablero si cambió y no hay un formulario abierto. Instalación: [SONDEO_POR_ACTIVIDAD.md](SONDEO_POR_ACTIVIDAD.md).
- **Clientes nuevos o modificados en Kommo:** aparecen al ejecutarse la tarea de dos horas. Los activadores de Google son aproximados; no son un reloj exacto al segundo.
- **Sincronizar con Kommo:** el botón antes llamado Actualizar se dedica a esa sincronización manual. No sustituye los guardados ni los sondeos internos. Puede usarse para incorporar un cliente nuevo sin esperar a la tarea de dos horas. La interfaz sigue disponible durante la descarga.
- **Mover a Ya disponible:** sigue consultando y modificando Kommo en vivo, con sus verificaciones de catálogo, etapas y confirmación posterior. Su resultado se refleja en la copia local inmediatamente; no espera las dos horas.

Si ya hay una sincronización en marcha, no se inicia otra en paralelo. Si hay una actualización en curso, el botón lo informa y no deja una marca que provoque descargas repetidas. El trabajo local sigue disponible; al terminar puedes volver a pulsarlo si necesitas incorporar un lead recién creado.

## Envíos y recuperación

Los envíos de cada navegador se procesan en orden y se conservan por cuenta y perfil. Una ficha con una acción en curso queda identificada; las demás siguen disponibles. Los envíos antiguos por confirmar se incorporan a la cola usando su identificador original.

Se mantiene la idempotencia: después de una respuesta perdida se consulta el registro antes de repetir una escritura. Los errores temporales tienen hasta tres intentos, con pausas, sin bloquear otros envíos listos. Un error de datos o de versión queda **Por revisar** en esa ficha. **Revisar formulario** permite corregirlo si el servidor confirma que todavía no se registró; si sí existe, debe completarse con el mismo identificador.

Las esperas de transporte son de hasta 45 segundos en operaciones locales y 120 en sincronización/publicación/pase real. Estos límites ya no mantienen abierto el formulario. Un plazo vencido no cancela por sí mismo la ejecución de Apps Script; por eso se conserva el mismo envío y se reconcilia.

La cola necesita almacenamiento del navegador y una pestaña abierta para seguir enviando. Cerrar la pestaña no convierte los pendientes en trabajos programados del servidor: se recuperan al volver a abrir. La sincronización de dos horas sí se ejecuta mediante activadores aunque nadie tenga el Portal abierto.

## Datos, permisos y velocidad

`PAM_Kommo_Clientes` conserva la copia persistente de clientes en el libro central. No guarda tokens. La caché compartida acelera las lecturas; si Google la desaloja, se vuelve a Sheets, sin descargar Kommo otra vez. Un error externo conserva la copia anterior y se informa de su antigüedad.

La descarga de Kommo no mantiene el bloqueo global de escritura mientras espera HTTP. Sólo toma brevemente ese bloqueo al publicar el resultado. Las escrituras de PAM mantienen control de versiones y operaciones para evitar duplicados y que dos personas sobrescriban una ficha.

Las búsquedas de fichas, operaciones y eventos usan coincidencias exactas por ID en sus columnas. Así una cotización individual no descarga miles de operaciones y eventos de otros clientes. El tablero comparte lecturas por revisión y omite los JSON completos de operaciones ya confirmadas cuando no los necesita.

El sondeo de revisión, que no devuelve fichas, evita repetir la validación HTTP del Portal durante un máximo de 60 segundos. Las lecturas de datos y **todas las escrituras** siguen validando los permisos centrales. Esa comprobación ligera no concede acceso a datos ni permite guardar con una cuenta revocada.

Los cambios realizados directamente en Sheets fuera de la aplicación no generan su señal de revisión. Una sincronización manual invalida las lecturas anteriores; no se debe utilizar la edición manual como flujo habitual del equipo.

## Verificar después de publicar

- Comprueba en los activadores que estén las dos funciones de esta mejora, sin duplicados.
- Comprueba que aparezca la fecha de clientes sincronizados, sin pedir nuevamente el acceso de cada cuenta.
- En dos cuentas, registra una pieza y verifica su aparición en la otra con el siguiente sondeo, manteniendo el formulario de otra solicitud utilizable.
- Prueba dos clientes seguidos y un reintento: cada pieza debe quedar en una sola fila.
- Prueba la sincronización manual con un lead nuevo y el pase a Ya disponible con un cliente cuyos productos ya estén publicados.
- Revisa en **Ejecuciones** de Apps Script las duraciones y errores reales durante el trabajo del equipo.

## SQL y límites reales

Esta corrección no necesita instalar una base SQL. Elimina las llamadas a Kommo de la ruta cotidiana y evita que la interfaz espere al guardado, pero no convierte Apps Script en un servidor de baja latencia garantizada ni en un sistema de WebSockets. La actualización entre personas usa sondeos de cinco segundos, sujetos a red y ejecución de Google.

Apps Script, Sheets y UrlFetch tienen cuotas y límites de concurrencia; las tareas programadas, contactos y validaciones también los consumen. Para nueve personas y un catálogo creciente hay que medir con sus datos y cuentas reales. Las pruebas simuladas demuestran el comportamiento y la reducción de consultas, no un tiempo garantizado en producción.

Si las duraciones o cuotas siguen siendo un límite, el siguiente paso es un backend transaccional con **PostgreSQL y una API** (por ejemplo, Supabase o Cloud Run con Cloud SQL), dejando Sheets como reporte/exportación. Para actualización por eventos puede añadirse un canal de tiempo real. SQL por sí solo no reduce la latencia de Kommo ni de autenticación: ambas integraciones deben seguir separadas del guardado local, como en este cambio.

## Pruebas reproducibles

```bash
node Proceso_PAM/tests/sincronizacion-local.test.js
node Proceso_PAM/tests/busqueda-indexada.test.js
node Proceso_PAM/tests/respuesta-rapida-browser.test.js
node Proceso_PAM/tests/flujo-lotes.test.js
node Proceso_PAM/tests/flujo-lotes-browser.test.js
node Proceso_PAM/tests/productos-catalogo.test.js
node Proceso_PAM/tests/productos-browser.test.js
```

Se simulan Kommo, Sheets y Google: operación sin HTTP externo, caída y evicción de caché, copia persistente, sincronización manual, activadores idempotentes, búsqueda con 2000 operaciones ajenas, sondeo entre ventanas, formulario inmediato, dos clientes en cola, errores aislados y continuidad del pase real.
