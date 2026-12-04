# PAM: sondeo solo durante el trabajo

## Instalar

En **Proceso PAM**, reemplaza **HTML PAM** y **Script SincronizacionPAM**. En **Portal RIM**, reemplaza **HTML Portal**. Publica una **nueva versión de las implementaciones existentes de los dos proyectos**, conservando sus URL. El equipo debe recargar el Portal y cerrar las pestañas antiguas para dejar de ejecutar el sondeo anterior de cinco segundos.

Se necesitan los tres archivos del paquete: PAM detecta interacción e inactividad; el Portal avisa que su marco se muestra u oculta; el servidor reduce las lecturas del sondeo. No hay que ejecutar funciones de configuración, cambiar permisos OAuth, reinstalar activadores ni importar datos. Esta mejora no activa la pausa temporal de PAM ni cambia la sincronización con Kommo cada dos horas.

## Cuándo consulta

- **Abrir o precargar PAM:** realiza las lecturas iniciales necesarias para mostrarlo, pero no inicia el sondeo periódico.
- **Interacción dentro de PAM:** pulsar, abrir un cliente, usar el teclado, escribir, cambiar un selector o desplazarse con rueda/táctil activa una comprobación después de una pequeña agrupación de 300 ms.
- **Mientras se trabaja:** consulta cada 15 segundos, siempre que haya interacción en el último minuto. Otra acción puede adelantar la próxima consulta; nunca se inicia una nueva antes de cinco segundos desde la anterior. No hay una solicitud por tecla o clic.
- **Confirmación de una acción:** puede adelantar la comprobación si la persona sigue activa. Las respuestas de los guardados ya actualizan la pantalla local. Una respuesta de cola que llega cuando la persona está inactiva no reanuda el sondeo.
- **Un minuto sin interacción:** deja de programar consultas. Mover el cursor sin actuar no mantiene la sesión de trabajo activa.
- **Cambiar de app, volver al inicio o esconder la pestaña:** pausa inmediatamente las nuevas consultas. Al volver a PAM, espera otra interacción para reanudarse; mostrarlo no basta.

Los eventos sintéticos de JavaScript no se consideran interacción. El aviso de visibilidad entre Portal y PAM se valida contra la jerarquía real de sus marcos y un canal por instancia. Incluye los marcos intermedios que utiliza HtmlService de Google. Estos avisos no conceden identidad ni permisos y no llevan tokens, clientes ni datos de negocio.

## Datos, errores y seguridad

El sondeo consulta una revisión y un estado breve; no descarga leads de Kommo. Si detecta cambios, actualiza el tablero solo cuando no hay un formulario abierto. No reemplaza los campos que una persona está editando.

Si una consulta ya estaba en vuelo cuando se ocultó la app, no se puede cancelar la ejecución de Apps Script, pero la respuesta tardía no inicia una actualización ni reanuda el ciclo. Los errores de conexión aumentan la espera hasta un minuto; una señal de cuota introduce una pausa mínima de cinco minutos para ese sondeo. Cualquier reintento sigue requiriendo actividad reciente y PAM visible.

En el servidor, el resumen se comparte en caché durante un máximo de 15 segundos y se invalida al guardar cambios o actualizar el resultado de sincronización. Con la caché caliente, el sondeo conserva una lectura de la sesión local, en lugar de releer toda la configuración en cada petición. Si Google desaloja la caché, se reconstruye con los datos persistentes; no consulta Kommo.

La comprobación de sesión central para estos metadatos sigue amortizada durante un máximo de 60 segundos y respeta el vencimiento de la sesión. Eliminar la sesión local impide seguir usando el sondeo, incluso con el resumen en caché. Las lecturas de datos y **todas las escrituras** siguen verificando los permisos centrales; los avisos de actividad no sustituyen esas comprobaciones.

Esta optimización reduce ejecuciones y lecturas; no garantiza que ninguna cuota de Google pueda agotarse. No detiene la sincronización de Kommo cada dos horas, los guardados pendientes, las lecturas iniciales ni las comprobaciones de sesión del propio Portal. La garantía de reposo se refiere a **consultarCambiosPAM**.

## Pruebas realizadas

Con servicios simulados y navegador: cero consultas de revisión al abrir sin interacción; eventos reales frente a sintéticos; agrupación de acciones; pausa por inactividad; recuperación de un cambio remoto al volver a trabajar; pestaña oculta; error de cuota sin bucle rápido; respuesta tardía; marcos anidados de Apps Script; cambio entre aplicaciones; lectura reducida de propiedades; invalidación por escritura; sesión revocada y guardados existentes. Se mantiene la tarea automática de dos horas.

La instalación y publicación reales se realizan con los pasos anteriores; no se cambió tu implementación desde este entorno.
