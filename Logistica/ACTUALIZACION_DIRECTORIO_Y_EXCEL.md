# Actualización de Logística · directorio único y Excel del 03-12-2026

## Instalar sobre el Portal actual

1. Reemplaza **Script `LogisticaServidor`**, **HTML `Logistica`** y **HTML `Configuracion`** con los archivos de `Portal RIM/` incluidos en esta entrega. Conserva sus nombres y los demás archivos del proyecto.
2. Publica una nueva versión de la **misma implementación** del Portal.
3. Como Administrador de Logística con permiso financiero, abre **Importar / actualizar Excel** y selecciona `PRIVADO/logistica-actualizacion-03-12-2026.json` del paquete.
4. Confirma y espera la confirmación del envío. Debe quedar la información de **14 pedidos del Excel nuevo y 1 pedido recibido en historial**, además de las **5 facturas**. La carga inicial anterior debe estar confirmada en ese mismo libro: este archivo es una actualización conciliada de aquella carga.
5. En **Pedidos → Internacional → Recibidos · historial**, busca **OC-183**. La orden **OC-046** conserva el ID y seguimiento de **OC-0046**; no se crea otra orden para esa corrección. Estas dos decisiones fueron confirmadas por el usuario.

Desde este entorno se prepararon y probaron el código y el archivo privado. No se modificó la hoja de producción ni se publicó una versión de Apps Script automáticamente.

## Directorio único

Se retira la sección independiente de proveedores de Logística. Las sugerencias de los formularios leen directamente **Leyenda_Proveedores**, o su nombre alternativo **Leyenda de proveedores**, las mismas columnas y la misma hoja utilizadas por Compras. No se crea ni se rellena un segundo directorio con los proveedores del Excel.

El botón **Directorio en Compras** abre Compras para las cuentas que ya tienen permiso de acceso a esa aplicación. Allí se administra el directorio con sus permisos actuales; Logística no amplía esos permisos.

Los proveedores escritos en pedidos y facturas históricos se conservan incluso si aún no están en el directorio de Compras. Los siete registros de la pestaña Proveedores del Excel se conservan únicamente en el archivo de celdas de origen; no reemplazan los contactos del directorio central. Si existía `Log_Proveedores` de la primera versión, queda intacta como respaldo, pero la app deja de leerla y escribirla. No borres tablas para instalar esta actualización.

## Conciliación y conservación

El JSON compara cada referencia con la carga inicial y actualiza solamente los campos modificados en el Excel. Conserva los IDs existentes, guías/notas agregadas después y abonos posteriores cuando la factura no cambió en el origen. No elimina registros ausentes. La excepción expresa es OC-183, marcada Recibido en almacén y visible en historial.

Si un mismo campo cambió tanto en el Portal como en el nuevo Excel y las versiones difieren, la carga se detiene con `LOG_ACTUALIZACION_CONFLICTO`, identificando referencia y campo, antes de iniciar las escrituras de negocio. No se decide automáticamente cuál de esas ediciones debe ganar. Los envíos pendientes de un registro deben confirmarse antes de actualizarlo. Reintentar el mismo archivo evita duplicaciones y permite recuperar una carga interrumpida.

Las **833 celdas originales del nuevo Excel**, incluidas sus fórmulas como texto inerte, se añaden a `Log_Origen_Excel` sin borrar la copia del primer archivo.

## Fechas del documento

- La fecha escrita `28/012/2026` se interpreta como **28/12/2026**, eliminando únicamente el cero adicional del mes; el texto original permanece archivado.
- **FINAL ENERO**, **FINAL FEBRERO** y **110/09/2026** permanecen visibles como texto original, con fecha exacta pendiente. No se inventa un día ni un año para esos textos. El formulario permite confirmar la fecha y entonces calcular los días.

## Pruebas

```sh
node Logistica/tests/servidor.test.js
node Logistica/tests/actualizacion.test.js
node Logistica/tests/portal-browser.test.js
node 'Portal RIM/tests/configuracion-browser.test.js'
```

Los servicios de Google se simulan en estas pruebas. Se verifican directorio compartido sin escrituras en Compras, permisos, historial, referencia corregida sin duplicar, conservación de ediciones y abonos, detección de conflictos y recuperación de doce fallos de escritura distintos. Se validó por separado el contenido real del archivo privado contra la información resultante de la importación simulada. Los datos comerciales no se incluyen en los tests ni en el código público.
