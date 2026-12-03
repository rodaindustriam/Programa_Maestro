# Configuraciones, sesión recordada y recuperación de datos

Esta actualización parte del HTML aprobado por Kelvin. Conserva el fondo y su animación, los iconos actuales y las conexiones existentes. Añade administración central y copias locales de los datos de Ventas, Compras y PAM.

## Instalar en los cuatro proyectos

Conserva las URL, secretos y manifiestos que ya funcionan. No reemplaces `appsscript.json`. Todos los archivos nuevos indicados como HTML se crean como HTML en Apps Script, sin escribir la extensión en el nombre.

**Conexión de Compras:** antes de reemplazar `Código.gs`, guarda el ID de su libro central en la propiedad `COMPRAS_SPREADSHEET_ID` del proyecto Compras. Consulta [la corrección de conexión](../Maestro_de_Compras/CORRECCION_LIBRO_CENTRAL.md).

Publica primero los tres módulos actualizados y, después, el Portal. Entre las dos publicaciones no administres aún usuarios; los módulos nuevos conservan compatibilidad con el Portal anterior.

| Proyecto | Actualizar archivos | Crear HTML |
| --- | --- | --- |
| Maestro de Ventas | `Código.gs`, `Seguridad.gs`, `PortalSesion.gs`, `PanelVentas.gs`, `Index.html` | `PortalCache` con el contenido de `Maestro_de_Ventas/PortalCache.html` |
| Maestro de Compras | `Código.gs`, `SeguridadCompras.gs`, `PortalSesion.gs`, `Compras.html` | `PortalCache` con el contenido de `Maestro_de_Compras/PortalCache.html` |
| Proceso PAM | `Código.gs`, `SeguridadPAM.gs`, `PortalSesion.gs`, `PAM.html` | `PortalCache` con el contenido de `Proceso_PAM/PortalCache.html` |
| Portal RIM | `Código.gs`, `SeguridadPortal.gs`, `ConexionModulos.gs`, `Portal.html`, `TrelloConexion.gs` | `Configuracion` con el contenido de `Portal RIM/Configuracion.html` |

En el proyecto Portal crea además el script **ConfiguracionPortal.gs** con el archivo del mismo nombre. El HTML se llama **Configuracion** y el script **ConfiguracionPortal**: Apps Script exige nombres base distintos, aunque uno sea HTML y el otro script. Conserva `Trello.html`, `PortalIntegrado.html` y los demás archivos existentes. Las tres copias de `PortalCache.html` llevan el mismo contenido, pero cada módulo requiere su propia copia.

En cada proyecto publica **Nueva versión de la implementación existente**, con la misma URL y los mismos ajustes de acceso. Después recarga el Portal y deja que las tres aplicaciones terminen su primer arranque actualizado.

El Portal verifica que cada módulo haya confirmado el control central de permisos. En Configuraciones, las direcciones muestran **Control de permisos activo** cuando esa confirmación llegó. Si un módulo todavía utiliza el código anterior, el servidor bloquea la administración de sus usuarios y pide actualizarlo y abrirlo: mostrar sólo un icono no basta para dar permisos de negocio.

## Usuarios y permisos

La cuenta propietaria conserva acceso a **Configuraciones**. Desde allí puede:

- Agregar usuarios mediante su correo de Google, nombre y cargo.
- Activar o desactivar cuentas sin borrar sus registros históricos.
- Elegir los módulos de cada usuario y el rol de negocio en cada uno.
- Asignar el ID de embudo para un perfil Ventas en PAM.
- Autorizar el tablero Data de Trello de manera explícita.
- Conceder administración del Portal a otra persona.
- Revocar las sesiones activas de una cuenta.
- Revisar el registro de cambios recientes.

Los roles disponibles son los que ya entiende cada aplicación:

| Módulo | Roles |
| --- | --- |
| Ventas | Vendedor, supervisora, propietario |
| Compras | Procura, LProcura, administradora, desarrollador |
| PAM | Ventas, supervisión, Procura, Data, administrador |
| Trello | Acceso explícito al tablero de Data |
| Logística | Icono reservado; continúa sin módulo de negocio publicado |

El cargo visible es una etiqueta: no concede privilegios por sí mismo. Administrar Configuraciones es un permiso separado. El propietario no puede desactivarse ni perder su administración desde el panel; tampoco se permite que otro administrador se quite accidentalmente su propio acceso.

Un cambio de usuario revoca sus sesiones previas. La cuenta afectada debe volver a verificar su identidad para recibir los permisos nuevos. La renovación habitual de la página no requiere repetir el acceso mientras la sesión siga válida. Cambiar permisos es una excepción intencional a esa comodidad.

Los perfiles actuales son la base inicial; no es necesario volver a cargar todos los correos. Los registros modificados y nuevos se guardan en las propiedades del Portal, sin añadir pestañas ni alterar las hojas de Ventas, Compras o PAM. Las consultas de los módulos comprueban su identidad y roles centrales; el alta no exige copiar el correo al código de cada módulo.

Los enlaces directos de un módulo conectado orientan al Portal. Las sesiones antiguas independientes ya no autorizan las operaciones de un módulo conectado; así no pueden saltarse una desactivación central. **Abrir en pestaña** desde el Portal sigue emitiendo un pase válido y conserva la presentación independiente.

Para PAM utiliza un embudo que ya esté mapeado en su integración Kommo. Este panel no crea embudos ni inventa sus etapas. Añadir un embudo departamental nuevo requiere configurar también el mapa de Kommo.

## Sesión y rendimiento

Valores iniciales:

- Recordar la sesión: activado.
- Duración: **30 días**. Una restauración válida renueva la sesión cuando queda menos de la mitad de ese período.
- Copia de datos por usuario: activada.
- Antigüedad máxima de la copia: **24 horas**, configurable entre 1 y 72.
- Consultas automáticas de estados: **30 segundos**, configurable entre 10 y 300.
- Actualización del catálogo de Ventas: **300 segundos**, configurable entre 60 y 1800.

La duración se aplica a sesiones nuevas o renovadas; para retirar accesos ya abiertos utiliza **Revocar sesiones**. Desactivar recordar sesión mantiene el acceso en la pestaña actual mediante almacenamiento de sesión, pero no pretende conservarlo después de cerrar el navegador.

Durante la verificación inicial se muestra **Recuperando tu espacio de trabajo**, sin presentar el formulario de correo. El formulario aparece cuando realmente hace falta autenticar. Una interrupción de red conserva el token y ofrece reintentar la conexión, en lugar de fingir que la sesión venció.

En el primer acceso se conserva la precarga completa. Si el usuario ya entró, tiene una sesión válida y sus preferencias y permisos siguen vigentes, el Portal abre el inicio y prepara las interfaces en segundo plano. Terminar esa carga no cambia la aplicación que la persona eligió ni destruye una edición abierta.

Cada módulo conserva sus lecturas principales en **IndexedDB**. La clave incluye aplicación, correo y alcance firmado de permisos y sesión; no contiene el token utilizable. La copia sólo se habilita después de validar el acceso actual en el servidor. No se restauran datos de otra cuenta o de un alcance distinto.

Las interfaces muestran la última información conservada y consultan los datos actuales en segundo plano. Se indica que se está trabajando con datos guardados. Si llega información distinta mientras la persona escribe, tiene un diálogo abierto o está guardando una operación, se aplaza su aplicación hasta que pueda actualizarse sin interrumpir ese trabajo. Las escrituras no se responden desde caché ni se reenvían automáticamente. Guardar una operación invalida las copias de su módulo.

Las copias tienen fecha de caducidad. El sistema limpia versiones antiguas del mismo usuario y copias de más de 72 horas. **Invalidar copias guardadas** cambia su versión en el servidor para que las próximas aperturas obtengan datos nuevos. No equivale a borrar remotamente todos los archivos del navegador.

Los datos guardados son una ayuda de visualización; las decisiones y permisos de negocio se siguen verificando mediante las funciones del servidor. En PAM no se restaura una copia cuando hay publicaciones o envíos locales pendientes, y una copia no se presenta como prueba de conexión actual con Kommo.

## Otras opciones

Se pueden actualizar las URL `/exec` de Ventas, Compras y PAM desde Configuraciones. Una modificación de esas conexiones invalida las copias anteriores. El panel acepta únicamente destinos de implementación HTTPS de Google Apps Script y nunca muestra los secretos de conexión ni las credenciales de Trello o Kommo.

Los cambios conservan una revisión para evitar que dos administradores se sobrescriban sin advertencia. Se registra quién cambió qué cuenta o parámetros y cuándo; el historial es limitado para respetar el almacenamiento de Apps Script.

## Límites reales

Apps Script continúa atendiendo solicitudes separadas. Esta actualización no convierte el servicio en un servidor propio siempre encendido ni elimina la verificación de sesión. Si el navegador borra o bloquea el almacenamiento, utiliza incógnito, no hay una copia utilizable o la sesión fue revocada, puede ser necesario volver a autenticar o cargar los datos completos. Si no se puede usar IndexedDB, la aplicación consulta el servidor normalmente.

Las copias son datos almacenados en el equipo. En equipos compartidos puede deshabilitarse su conservación. La autorización del servidor sigue siendo obligatoria; los datos conservados no crean una sesión sin verificar.

La mejora de lectura no sustituye la base de datos ni migra los catálogos: Sheets, Kommo y Trello conservan sus procesos y fuentes actuales.

## Validación

```bash
node 'Portal RIM/tests/configuracion.test.js'
node 'Portal RIM/tests/configuracion-browser.test.js'
node 'Portal RIM/tests/cache-browser.test.js'
node 'Portal RIM/tests/restore-ventas.test.js'
node 'Portal RIM/tests/preload-recovery.test.js'
node 'Portal RIM/tests/trello-browser.test.js'
node Proceso_PAM/tests/productos-catalogo.test.js
```

Las pruebas usan servicios simulados. Se comprueba administración, alta en módulos sin directorios estáticos, revocación, aislamiento de permisos, restauración sin formulario, copias persistentes y actualización diferida. La corrección posterior de salida por PAM y giro centrado se documenta en [CORRECCION_PRECARGA_PAM.md](CORRECCION_PRECARGA_PAM.md).
