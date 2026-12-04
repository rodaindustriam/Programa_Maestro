# PAM: varios productos, IVA y pendientes por cotizar

## Instalar en el proyecto Proceso PAM

Actualiza estos **cuatro archivos existentes** con sus versiones del respaldo:

- `Código.gs`
- `PerfilesDemo.gs`
- `KommoReal.gs`
- `PAM.html`

Conserva `ProductosCatalogo.gs`, los demás archivos de Kommo, seguridad y sesión del Portal, el manifiesto, las propiedades y sus credenciales. No crees un proyecto ni archivos adicionales para esta actualización.

Publica una **nueva versión de la implementación existente de PAM**, con la misma URL y ajustes de acceso. En Portal RIM entra a PAM y pulsa **Reabrir**. No es necesario modificar Portal, Ventas o Compras.

El servidor añade automáticamente el encabezado **IVA_COMPRA** al final de `PAM_Solicitudes` al abrir el tablero. Conserva las columnas, datos y operaciones existentes; no exige ejecutar de nuevo la inicialización ni importar los Excel antiguos.

## Vendedoras: una captura para varias piezas

En **Registrar pieza / Agregar pieza / Nueva solicitud**, el cliente y su asignación se eligen una sola vez. **Agregar otro producto** añade referencia y cantidad. Se pueden enviar hasta **30 productos** juntos.

Cada pieza tiene su propio ID, cantidad, versión y fila en `PAM_Solicitudes`; no se mezclan varios códigos en una celda. Los productos del mismo lead se siguen agrupando bajo el cliente en D.R.D. La edición de una ficha existente conserva el formulario individual.

El cliente, teléfono, asesora, embudo y prioridad de los registros reales siguen procediendo de Kommo. Los registros de otras asesoras continúan protegidos por los permisos del servidor.

## Procura: lista consolidada para cotizar

La sección **Clientes en procesamiento** se sustituye por **Pendientes por cotizar**, dentro de **Procura y Data**. Para perfiles de Procura se coloca antes de las columnas para facilitar el trabajo conjunto; Data conserva primero sus columnas. Reúne las piezas registradas que aún están Por ubicar, incluyendo las que Procura ya tomó y todavía no cotizó.

Cada fila muestra fecha, producto, cantidad, asesora, cliente, últimos cuatro dígitos, IVA y acceso a la cotización. Respeta los filtros de búsqueda, asesora y VIP del tablero. Prioriza VIP y luego las solicitudes más antiguas.

- Selecciona filas individualmente o marca todos los pendientes visibles.
- **Copiar seleccionados** o **Copiar toda la lista** genera texto con columnas separadas por tabulaciones, para pegar en Excel o compartir con proveedores. Si el navegador no permite copiar automáticamente, se abre el texto seleccionado para copiarlo manualmente.
- **Tomar seleccionados** gestiona hasta 30 piezas de varios clientes con un solo envío. Permanecen en la lista hasta registrar su cotización.
- **Cotizar** abre la ficha de esa fila. Cuando la cotización se confirma, la pieza sale de esta lista y aparece En cálculo para Data.

La copia no tiene el límite de 30 filas: incluye toda la lista visible según sus filtros. Los leads sin piezas registradas permanecen en D.R.D.; no se inventan referencias para incluirlos en la cotización.

La lista es de consulta para Data; la toma de solicitudes sólo está habilitada para perfiles con permiso de Procura.

## IVA sin suposiciones sobre precios

Procura y Data pueden indicar **Con IVA**, **Sin IVA** o **Por confirmar** en sus formularios. Se conserva por producto y se muestra en fichas, tarjetas D.R.D. y detalle de cotización para Data.

Los registros anteriores quedan como **Por confirmar**, nunca como Sin IVA por defecto. Es un indicador de la oferta: no aplica una tasa de impuesto ni modifica costos, precios, fórmulas o el catálogo de Ventas automáticamente. Las vendedoras reciben el indicador, pero no los costos ni las notas privadas de Procura.

## Guardados, cambios de etapa y recuperación

El cliente se verifica con Kommo una sola vez por envío de varios productos, en lugar de consultarlo de nuevo por cada renglón. Esa lectura no procede del navegador ni se reutiliza entre envíos distintos.

Los guardados normales y las tomas devuelven las fichas confirmadas. La interfaz actualiza esas fichas sin descargar otra vez todo el tablero ni todos los leads de Kommo. Las lecturas anteriores a una modificación no pueden sobrescribir su resultado confirmado. El pase real a Ya disponible devuelve las versiones nuevas de las fichas; así la confirmación posterior puede continuar sin esperar una recarga ni regresar visualmente a Procesando.

Los envíos usan identificadores estables. En un envío de varias piezas se valida el contenido completo antes de iniciar escrituras nuevas. Si la conexión falla a mitad del registro, pueden quedar algunas filas guardadas: **Reintentar el mismo envío** completa las restantes sin duplicar las anteriores. No se presenta el lote como una transacción atómica de Sheets.

Una respuesta perdida después de guardar se contrasta con el registro del servidor. Si ya fue confirmada, se recupera el resultado y se libera la ficha. Una operación incierta de otro cliente no bloquea todo el sistema ni se sobrescribe cuando se trabaja en otra solicitud. Los envíos anteriores se conservan y aparecen en el aviso para reintentar.

Las llamadas de la interfaz tienen un límite de espera de 25 segundos. Agotar ese plazo no cancela la ejecución del servidor ni significa que el guardado haya fallado: se conserva el mismo identificador para consultar y reintentar. Si el almacenamiento del navegador impide conservar otro envío pendiente, se informa y se mantiene el anterior.

La publicación real en Productos y el pase a Ya disponible conservan las verificaciones de catálogo, permisos, versiones y estado real de Kommo. Esta actualización no promete que toda falla externa desaparezca; evita bloqueos globales y confirma los resultados antes de mostrarlos como hechos.

## Validación

```bash
node Proceso_PAM/tests/flujo-lotes.test.js
node Proceso_PAM/tests/flujo-lotes-browser.test.js
node Proceso_PAM/tests/productos-catalogo.test.js
node Proceso_PAM/tests/productos-browser.test.js
```

Las pruebas usan Sheets, Kommo y Google simulados: varios productos en filas distintas, metadatos del cliente, errores antes y después de escritura, reintentos sin duplicados, permisos, IVA, copia de la lista, toma conjunta, respuestas directas, envíos pendientes de otros clientes y lecturas atrasadas. La interfaz se revisa en escritorio y móvil.

Después de publicar, verifica con un cliente real de prueba: registra dos piezas, comprueba sus dos filas, copia la lista de Procura, toma ambas y guarda una cotización con IVA. Comprueba en Data el indicador antes de publicar y realizar el pase del lead.

## Actualización posterior de rendimiento

Para separar Kommo del trabajo diario y enviar sin bloquear formularios, aplica además [OPTIMIZACION_SINCRONIZACION.md](OPTIMIZACION_SINCRONIZACION.md). Sustituye el refresco frecuente del CRM y la espera de 25 segundos descritos anteriormente por sincronización cada dos horas y una cola de envíos.
