# Proceso PAM · Publicar directamente en Productos

El formulario de Data ahora registra el artículo en el catálogo real de Ventas cuando se pulsa **Publicar en Ventas**, después de ingresar los precios y confirmar su ubicación. El pase del lead en Kommo continúa como una acción separada y conserva el error `KOMMO_CATALOGO` si el código no aparece en Productos.

## Actualizar el proyecto PAM

En **RIM - Proceso PAM**:

1. Reemplaza **Código.gs**, **KommoReal.gs** y el HTML **PAM** con sus versiones de esta carpeta.
2. Crea o actualiza el archivo de script **ProductosCatalogo.gs** y copia su contenido.
3. En la barra izquierda del editor, abre **Servicios → + → Google Sheets API**, selecciona **v4**, identificador **Sheets**, y agrega el servicio. Si el proyecto usa un proyecto estándar de Google Cloud, comprueba también que **Google Sheets API** esté habilitada en ese proyecto.
4. Publica **Nueva versión** de la implementación actual, conservando su URL, ejecución como propietario y acceso **Cualquier usuario**. El Portal seguirá utilizando la misma URL.

No necesitas modificar Ventas, Compras, el Portal ni sus propiedades para esta actualización. Se conservan los accesos de Paul y Administración para Data y los permisos actuales del resto del equipo.

El manifiesto del respaldo incluye la dependencia de Sheets v4. **No sustituyas el manifiesto completo si tu implementación ya funciona:** agregar el servicio desde Servicios mantiene su configuración de acceso. Los scopes de hojas de cálculo y solicitudes externas ya estaban presentes.

## Si aparece «Cannot read properties of undefined (reading 'apply')»

El navegador está intentando llamar a `obtenerOrdenProductosPAM`, pero esa función no está disponible en la versión de la aplicación que tiene cargada. Esto sucede antes de consultar Google Sheets; no demuestra un problema con el servicio Sheets v4.

Comprueba que `ProductosCatalogo.gs` esté guardado en el proyecto **RIM - Proceso PAM**. Después abre **Implementar → Administrar implementaciones → lápiz → Nueva versión → Implementar**, conservando la implementación y su URL. En el Portal, con PAM seleccionado, pulsa **Reabrir**. Una interfaz precargada conserva la lista de funciones de la versión con la que se abrió; cerrar y volver a abrir solamente el formulario no la renueva.

Si creaste una implementación nueva con otra URL, la propiedad `PORTAL_URL_PAM` del Portal debe apuntar a esa nueva URL. Actualizar la implementación existente evita cambiar ese destino.

## Elegir la ubicación

Al abrir **Preparar producto**, Data completa el código, marca, descripción y precios mayor BCV y divisa. No ingresa el detal.

La sección **Ubicación en Productos** consulta el orden físico del catálogo y sugiere posiciones por la referencia y los códigos similares. La sugerencia no reordena la hoja y no se publica automáticamente al escribir un precio.

El selector muestra:

- Arriba, en menor tamaño: la referencia que quedará antes.
- En el centro: el producto nuevo y sus precios.
- Abajo, en menor tamaño: la referencia que quedará después.

Puedes desplazarte con la rueda del ratón, deslizar el área central en pantalla táctil, pulsar las referencias vecinas o utilizar flechas arriba/abajo del teclado. PageUp/PageDown avanzan diez posiciones; Inicio/Fin llevan a los extremos. También puedes indicar directamente la fila de inserción. Las posiciones sugeridas permiten saltar rápidamente a referencias cercanas.

Confirma la ubicación con la casilla y pulsa **Publicar en Ventas**. Cambiar el código, los precios o la ubicación vuelve a pedir la confirmación. Si otra persona cambió el orden del catálogo, actualiza el selector y revisa los dos vecinos antes de guardar.

Para una ficha que ya estaba preparada con la versión anterior, la tarjeta de Data incluye **Publicar ficha en Ventas**. Abre el mismo formulario con sus datos y permite insertarla ahora en Productos, sin volver a pasar por Procura.

## Qué se escribe

Se inserta una fila completa nueva en la posición elegida. Los artículos posteriores se desplazan una fila. No se utiliza una fila existente para sobrescribir otro producto ni se añaden columnas.

Los campos del producto se escriben en las columnas A:P utilizadas por Ventas: código, marca, medidas, referencias, descripción, tres existencias iniciales en cero, precios mayor BCV/divisa y proveedor autorizado. Se conserva el formato y la validación de datos de la zona. El indicador de original se inicia desactivado, respetando si la columna utiliza una casilla.

Las columnas M:N se calculan con las fórmulas existentes de Productos:

- Para fórmulas por fila se copia la fórmula de una fila cercana, ajustando sus referencias.
- Para fórmulas matriciales se mantiene la raíz. Si se inserta en la primera fila de productos, la raíz matricial se conserva en M2/N2 para incluir el artículo nuevo.
- Si no se encuentran fórmulas o no se obtienen dos precios positivos, el envío no se da por completado.

No se inventa un porcentaje de margen. Las existencias de los artículos que ya estaban en el catálogo se conservan. La ficha PAM y su bitácora guardan el registro y los precios calculados del artículo publicado.

El nombre de catálogo se entiende como el código maestro completo de la columna A, incluida la marca. No se permite crear dos productos con ese mismo nombre. Si hay una coincidencia literal y única, el botón cambia a **Confirmar producto existente**: se verifican marca, proveedor, precios mayor y los dos precios detal positivos, y se vincula la ficha PAM sin insertar ni modificar otra fila. Si los datos difieren, se pide revisar; no se sobrescriben. Se conserva además la protección previa frente a variantes de mayúsculas y espacios.

Si ya existen dos filas con el mismo nombre, PAM bloquea la vinculación hasta revisar el catálogo. Coincidir solamente en la descripción comercial o en una parte de la referencia no vincula productos.

La nueva referencia aparecerá en Ventas cuando se actualice su catálogo mediante el botón de actualización o la sincronización habitual. La publicación no recarga a la fuerza otras interfaces abiertas.

## Formulario y registro sin bloquear el panel

Al pulsar **Registrar pieza** o **Agregar pieza** desde el D.R.D., el formulario conserva ese cliente y oculta el selector; ya no incluye la barra de búsqueda de clientes. El botón global **Nueva solicitud** mantiene una lista para elegir un lead cuando todavía no hay uno seleccionado.

Se muestran de inmediato los datos del tablero y se completan los detalles de contacto con la misma consulta de Kommo. Se anticipan algunos contactos y los botones sobre los que se posa el cursor o reciben foco. Se reutiliza cada consulta en curso y la caché del navegador durante dos minutos; el servidor conserva una caché autorizada por cuenta durante 90 segundos. Guardar una solicitud vuelve a validar los datos en Kommo sin usar esa caché. No se descargan los contactos de cientos de leads en cada actualización. Si un contacto aún no está precargado, se completa al abrir sin bloquear la escritura de la pieza; guardar espera a que termine esa consulta.

Para Data se precarga el índice de Productos y se reutiliza durante un minuto. **Actualizar orden del catálogo** fuerza su consulta. La validación del servidor permanece activa para detectar cambios de posición.

Al confirmar una publicación, el formulario se cierra y la tarjeta muestra **Registrando en Productos…**. Se puede buscar, cambiar de panel y preparar otros productos mientras el navegador envía los registros en cola. Solo tras la respuesta verificada se muestra **Publicado en el catálogo de Ventas**. El botón del pase sigue bloqueado para un cliente con registros en curso; no se presenta una escritura pendiente como completada.

La cola conserva los datos y el mismo identificador de cada operación en el almacenamiento del navegador, separado por usuario y modo. Si falla la respuesta, se intenta reconciliar la fila existente. Si no se puede confirmar, se muestra el error con **Reintentar** y **Revisar formulario**; el error no desaparece en silencio. Al recargar, el mismo usuario reanuda los envíos guardados sin crear operaciones distintas. Si el navegador impide conservar un envío, no se inicia la escritura.

La ejecución en segundo plano funciona mientras PAM sigue abierto en el Portal. Cerrar la pestaña no garantiza completar las llamadas que aún no llegaron al servidor; los envíos conservados se reanudan al volver. No se crean activadores programados nuevos.

Cada nueva publicación invalida la precarga del catálogo. Para trabajos aún no enviados, la cola puede actualizar el número de fila si los dos vecinos confirmados siguen juntos; si cambiaron, solicita revisar la ubicación. Los reintentos de una operación ya enviada mantienen su contenido original para conservar la idempotencia.

## Recuperar el error CATALOGO_MARCADOR

Si apareció **«CATALOGO_MARCADOR: Ubicación de publicación no válida»** y la fila sí existe, falló la interpretación de la ubicación del marcador después de insertar. No elimines el producto ni vuelvas a crearlo con otra operación.

Esta versión normaliza los identificadores e índices devueltos por Sheets, admite el ID de hoja 0 omitido en JSON y, si la ubicación está incompleta, consulta la fila por el ID del marcador. Solo acepta una fila de Productos, fuera de la cabecera.

Actualiza los cuatro archivos indicados arriba, publica una Nueva versión de la misma implementación y pulsa **Reabrir** en el Portal. Al cargar el tablero con Data o Administración se comprueban hasta cinco publicaciones pendientes de la cuenta (Administración puede recuperar las demás). Si tienen una fila marcada o una coincidencia de nombre exacta y única, con código, marca, proveedor y precios correctos, se completa la confirmación sin insertar otra fila. No se mueve el lead automáticamente.

El botón de publicación desaparece al confirmar. Si la fila existe pero aún no se pueden validar sus precios, se muestra **Confirmar registro existente** con el error correspondiente. Un envío antiguo guardado en el navegador también se reconcilia antes de permitir el pase del lead.

Para investigar un caso que siga pendiente, la cuenta propietaria puede ejecutar **diagnosticarPublicacionesPAM**. Solo consulta los últimos cinco pendientes y muestra su marcador, fila resuelta y último error; no imprime credenciales ni inserta productos.

El catálogo real y la solicitud PAM son los registros principales. Un fallo al actualizar la ficha auxiliar antigua o anotar actividad se devuelve como advertencia y no convierte una inserción verificada en una publicación fallida. Se conserva la comprobación `KOMMO_CATALOGO` antes del pase.

La consulta del orden calcula una sola huella para todo el catálogo. El guardado reutiliza la lectura inicial y revalida el orden con una consulta reducida; al confirmar, el navegador actualiza la tarjeta con la respuesta, sin volver a descargar todos los embudos. La sincronización periódica con Kommo continúa.

## Si se interrumpe el registro

La inserción de la fila, sus datos, fórmulas y marcador de operación se envían en un lote atómico de Google Sheets. El marcador es metadata asociada a la fila; no añade columnas ni pestañas.

Si la respuesta se pierde, se comprueba el marcador antes de reintentar. No se inserta una segunda fila para el mismo envío. Si falta o no se puede interpretar el marcador, se busca además una coincidencia literal y única del nombre; se verifican los demás datos antes de confirmar. No se inserta otra fila cuando existe esa coincidencia. La solicitud PAM solo se confirma una vez verificados el producto y sus precios.

- **CATALOGO_POSICION:** cambió el orden. Antes de enviar, actualiza el selector. Si el envío ya está pendiente y aún no insertó el artículo, utiliza **Revisar ubicación** en el aviso del envío; confirma la nueva posición para recuperar esa misma operación.
- **CATALOGO_DETAL:** el producto ya tiene una fila, pero sus fórmulas no devolvieron precios positivos. Corrige las fórmulas y usa **Reintentar** sobre el mismo envío.
- **CATALOGO_MARCADOR:** no se pudo resolver con seguridad la fila marcada. Conserva el envío y revisa el diagnóstico; no se vuelve a insertar a ciegas. Si los vecinos cambiaron después de insertar, se muestra una advertencia de ubicación sin duplicar ni mover el producto.
- **CATALOGO_DUPLICADO:** el código ya existe; no se escribió sobre él.
- **CATALOGO_SERVICIO / CATALOGO_API:** revisa el servicio Sheets v4 y su habilitación en Google Cloud. Conserva el envío pendiente para reintentar si ya quedó registrado en la bitácora.

Los envíos de prueba anteriores que todavía estén pendientes mantienen su comportamiento original. Esta actualización no publica de forma masiva las fichas históricas ni mueve leads automáticamente.

## Validación

Las pruebas usan Sheets y Kommo simulados:

```bash
node Proceso_PAM/tests/productos-catalogo.test.js
node Proceso_PAM/tests/productos-browser.test.js
```

Cubren orden e inserción entre vecinos, conservación de existencias, cálculo de precios, fórmulas matriciales al inicio, códigos duplicados, cambios de catálogo, respuesta perdida, reubicación de un envío pendiente, fichas antiguas y texto que debe guardarse como texto. También cubren el error posterior a la inserción, índices como texto, ID de hoja 0 omitido, recuperación por metadata y rechazo de rangos ambiguos. El navegador verifica la sugerencia, la rueda con teclado, la confirmación obligatoria, la publicación, tamaños móviles, la desaparición del botón, la recuperación de un envío local antiguo y el pase a Kommo sin una recarga completa. También comprueba respuestas demoradas, fallo antes de escribir, reintento con el mismo ID, cola conservada al recargar, precarga de contactos y catálogo, y el bloqueo del pase mientras se registra un producto.

Las pruebas de navegador requieren Playwright y Chromium. Configura `CHROMIUM_PATH` si Chromium está en otra ruta. La escritura real sobre tu hoja debe comprobarse después de habilitar el servicio y publicar la nueva versión.

La comprobación visual general `Portal RIM/tests/browser.test.js` tiene un fallo previo en el umbral de posición de los productos de Ventas (`Productos visibles en la parte superior`). Se reprodujo también con el respaldo sin cambios `c9c961e`; no forma parte de las pruebas de registro PAM. Las pruebas de servidor PAM, navegador PAM y SSO sí pasan para esta actualización.
