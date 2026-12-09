# PAM: tarjetas de contacto y desplazamiento único

## Instalación de esta actualización

En el proyecto **RIM - Proceso PAM**, reemplaza completos estos cuatro archivos existentes:

- `PAM.html` — HTML.
- `KommoReal.gs` — Script.
- `SincronizacionPAM.gs` — Script.
- `PerfilesDemo.gs` — Script.

Guarda y publica una nueva versión de la implementación existente de PAM, conservando su URL y acceso. No cambies el Portal, los otros módulos, los activadores, las credenciales ni el manifiesto. Cierra las pestañas antiguas y vuelve a entrar.

Los datos nuevos llegarán con la siguiente sincronización de dos horas. Para incorporarlos antes, pulsa una vez **Sincronizar con Kommo**. No es necesario inicializar ni reimportar hojas.

## Tarjetas

El D.R.D. muestra el cliente, la asesora y el identificador del lead, seguidos de sus fechas, teléfono y estado geográfico. La presentación se aplica tanto a clientes sin piezas como a los que ya tienen productos registrados. Si una empresa tiene un contacto con otro nombre, también se muestra ese contacto.

**Creado** y **Actualizado** corresponden a las fechas del lead en Kommo; se presentan con la zona horaria de Caracas. No son la fecha de sincronización ni la fecha de creación del contacto. Cuando no existen fechas del lead, se identifica la fecha local como **Solicitud**, si está disponible. Los datos ausentes se indican sin inventarlos.

El botón **Registrar pieza** tiene fondo azul y texto blanco, al igual que **Agregar pieza**. El buscador local también encuentra teléfonos y estados. Las columnas del tablero muestran todas sus tarjetas sin límites de altura ni desplazamiento vertical interno. Se recorren con la barra principal de la página; en pantallas pequeñas las columnas pasan una debajo de otra. Los formularios conservan su desplazamiento cuando es necesario, y las tablas anchas pueden desplazarse horizontalmente en móvil.

## Origen del estado y consumo

Se lee el campo geográfico de la respuesta que ya entrega Kommo, con prioridad: lead, contacto principal y empresa vinculada. Se reconocen nombres como **Estado**, **Estado del país**, **Estado de residencia**, **Estado / Provincia** y **Provincia**, sin utilizar la etapa comercial como ubicación.

Si tu campo tiene otro nombre, puede indicarse su ID real en la propiedad de script opcional `PAM_KOMMO_CAMPO_ESTADO_ID`. No inventes un ID: debe ser el del campo geográfico configurado en tu cuenta. Si no se identifica o no tiene valor, aparece **Sin estado registrado**.

Las fechas y los campos del lead viajan con el listado habitual. El teléfono y el estado de las fichas se conservan en la copia local. Las fichas antiguas cuyo estado no esté en el lead necesitan completarse **una vez**, durante la sincronización existente: esto sí consume las solicitudes necesarias a Kommo, dentro del presupuesto de tiempo y en tandas de hasta cinco. Si faltan muchas, se completan progresivamente en sincronizaciones posteriores; no hay un activador adicional. Las fichas ya completadas se reutilizan, también cuando varios leads comparten contacto o empresa durante esa ejecución.

Mostrar tarjetas, buscar, desplazarse y abrir el formulario no descarga fichas de Kommo. Las operaciones mantienen sus llamadas habituales a Apps Script y las comprobaciones de sesión. Se conservan la sincronización de dos horas y el sondeo condicionado por actividad; no se reactiva el antiguo proceso de cinco minutos.

## Verificación

Pruebas con datos simulados: 603 leads visibles del D.R.D. en una página, ninguna barra vertical dentro de las columnas, fechas de Caracas, teléfono y estado en tarjetas con y sin artículos, conservación de datos al guardar una pieza sin recargar el tablero, búsqueda local, campos escapados y vista móvil. También se verificaron la migración única de fichas, la separación de datos comerciales, el flujo de Procura y el sondeo por actividad.

Actualización preparada y probada localmente. No se ha publicado en Apps Script ni modificado los datos reales.
