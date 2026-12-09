# PAM: catálogo compartido e imágenes de referencia

## Instalar los archivos completos

Esta actualización afecta tres proyectos. El ZIP conserva sus carpetas para distinguirlos. Reemplaza cada archivo completo en el proyecto indicado; no pegues fragmentos.

### 1. Maestro de Ventas

Reemplaza:

- `Código.gs` — Script.
- `PortalIntegrado.html` — HTML.

El inventario incluye la fila de origen de cada producto dentro de la misma respuesta existente. El publicador comparte esa fila junto con los campos que ya utilizaba Logística. No se agregan lecturas de la hoja para obtenerla ni se comparten precios o credenciales por ese canal.

### 2. Portal RIM

Reemplaza:

- `Portal.html` — HTML.
- `LogisticaItems.gs` — Script.

`index.html` se mantiene como espejo en el repositorio; la implementación de Apps Script utiliza `Portal.html` y no necesita crear un segundo HTML index.

El Portal permite que PAM reciba la misma copia en memoria que ya consume Logística. Se verifica la sesión, el marco emisor y el identificador de la petición. Las respuestas pendientes dejan de ser válidas al cambiar la sesión. La alternativa de Logística conserva el número de fila.

### 3. RIM - Proceso PAM

Reemplaza:

- `Código.gs` — Script.
- `PAM.html` — HTML.
- `PerfilesDemo.gs` — Script.
- `ProductosCatalogo.gs` — Script.
- `appsscript.json` — manifiesto existente.

Crea **`ImagenesPAM.gs`**, de tipo **Script**, y copia su contenido completo. El archivo del ZIP contiene tanto el inicio como el final; no es una función aislada.

El cambio del manifiesto añade `https://www.googleapis.com/auth/drive`, requerido por DriveApp. Conserva la zona horaria, los permisos anteriores, el servicio de Sheets y las opciones de la aplicación web. Si tu manifiesto tiene integraciones adicionales que no están en esta copia del proyecto, conserva esas entradas y añade el permiso de Drive a `oauthScopes`.

Desde la cuenta propietaria que ejecuta PAM:

1. Guarda todos los archivos de PAM.
2. Ejecuta **`prepararImagenesPAM`** una vez desde el editor y concede el acceso a Drive.
3. Se crea la carpeta **RIM - Referencias privadas PAM**, dentro del Drive de esa cuenta, y la hoja de metadatos `PAM_Imagenes` en el libro configurado. Su ID se conserva en la propiedad `PAM_IMAGENES_CARPETA_ID`.
4. Publica nuevas versiones de las implementaciones existentes de Ventas, Portal y PAM, conservando sus URL y opciones de acceso.
5. Cierra las pestañas anteriores y vuelve a entrar al Portal.

No cambies los activadores. No ejecutes una reimportación ni borres hojas. La columna `IMAGENES_JSON` se añade al final de `PAM_Solicitudes` cuando la nueva versión prepara el esquema, sin mover los datos existentes. Los registros anteriores siguen funcionando sin imágenes.

Si ya habías elegido una carpeta mediante `PAM_IMAGENES_CARPETA_ID`, se utiliza esa carpeta; debe estar bajo el control de la cuenta que ejecuta PAM. El código no vuelve públicos los archivos ni cambia su configuración de uso compartido. Evita mover, editar o borrar manualmente archivos referenciados: si cambian o se retiran, el visor indicará el problema.

## Guía de alojamiento

- Primero se solicita al Portal el catálogo que ya cargó Ventas o Logística. Esta transferencia entre marcos se realiza en memoria, sin volver a leer los 11.000 productos.
- Si esa copia no está disponible, PAM obtiene una sola copia alternativa de `Productos` y la conserva durante la sesión. No vuelve a cargarla al abrir cada formulario, buscar o mover la rueda.
- Después de publicar un producto, PAM incorpora la fila confirmada a su copia en memoria y ajusta las filas siguientes. No necesita descargar de nuevo todo el catálogo para continuar alojando productos.
- **Actualizar orden del catálogo** realiza una lectura explícita. Se conserva para recuperar referencias recientes o resolver una posición que cambió.
- La guía muestra las referencias vecinas de la posición elegida. Al publicar, el servidor lee y verifica el catálogo actual y las referencias vecinas antes de insertar. Esa comprobación sigue siendo necesaria para evitar errores por cambios simultáneos.
- Los cambios de precio no invalidan por sí solos la posición compartida; un cambio de vecinos sí exige actualizar y confirmar nuevamente. No se publican precios ni datos internos de proveedor por el puente compartido.
- Las filas sin código se conservan como huecos mediante su número de origen. Si una copia antigua de Ventas no incluye filas, la comprobación del servidor sigue evitando una inserción basada en referencias incorrectas; utiliza Actualizar orden del catálogo o publica también Ventas con los archivos de este paquete.

## Imágenes por producto solicitado

Cada renglón de la solicitud admite hasta **tres imágenes** JPG, PNG o WebP. Se selecciona primero el cliente. La imagen original puede tener hasta 12 MB; el navegador la convierte a JPG, limita su lado mayor a 1.600 píxeles y exige que la versión enviada no supere 800 KB. La versión optimizada es la que se conserva en Drive; no se sube también el original.

El formulario muestra la previsualización y el estado del envío. Una imagen pendiente o fallida impide guardar hasta terminar, reintentar o quitar esa referencia. Los reintentos de la misma carga reutilizan su identificador y no duplican el archivo ya confirmado. Un fallo conserva los textos y cantidades del formulario. Tras completar la carga, las colas de guardado contienen identificadores de imágenes, nunca los datos binarios.

Al enviar varios productos juntos, cada uno conserva su propia lista de imágenes. La asociación se valida en el servidor contra el cliente, embudo y cuenta que realizó la carga. Las referencias que ya estaban asociadas se pueden conservar al editar la solicitud conforme a los permisos existentes.

Ventas puede consultar sus imágenes y Procura/Compras, Data y Supervisión pueden consultar las de las solicitudes que su perfil permite ver **dentro de PAM**. No se ha agregado una copia de estas solicitudes al proyecto separado Maestro de Compras.

Aparece **Ver imágenes (n)** en el producto del D.R.D., en las tarjetas de trabajo, la ficha, el formulario de Procura y la lista de pendientes por cotizar. El visor valida el acceso a la solicitud antes de leer el archivo privado en Drive. Los usuarios no necesitan permisos directos sobre la carpeta. Supervisión conserva su acceso de consulta.

El tablero solo descarga metadatos pequeños (nombre, tamaño y referencia). Las imágenes se descargan al abrir el visor y se reutilizan en memoria al volver a verlas. Esa caché se limpia al cambiar de perfil o cerrar sesión. Cargar o abrir imágenes sí requiere las operaciones correspondientes de PAM/Drive y sus comprobaciones de sesión; no son llamadas a Kommo.

Quitar una referencia del formulario no borra el archivo de Drive. Una imagen que se subió y cuya solicitud se cancela puede permanecer sin asociar en esa carpeta. No se ejecuta una limpieza automática que pueda borrar imágenes de solicitudes anteriores. Esto conserva los archivos y evita tareas periódicas adicionales.

## Comprobaciones realizadas

Pruebas locales con servicios simulados, sin tocar hojas, Drive ni implementaciones reales:

- Catálogo compartido de 11.000 referencias entre Ventas, Portal, PAM y Logística; ausencia de una nueva lectura para la guía; alternativa única y reutilización.
- Rueda de alojamiento, publicación con vecinos verificados, rechazo de posiciones alteradas y mantenimiento de las fórmulas existentes.
- Imágenes distintas en dos productos del mismo envío, compresión, previsualización, respuesta perdida y reintento sin duplicar archivos.
- Restricciones de tipo/tamaño, tres referencias por producto, aislamiento por cliente/embudo y acceso de lectura de Compras/Supervisión.
- Carga diferida del visor, caché, protección de metadatos y vista móvil.
- Flujo de Procura y sondeo por actividad conservados. La sincronización de Kommo sigue cada dos horas.

Los archivos están preparados para instalar. El respaldo en GitHub no publica Apps Script ni concede permisos de Drive por sí mismo.
