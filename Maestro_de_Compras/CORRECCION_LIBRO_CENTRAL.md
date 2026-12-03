# Compras: conexión explícita al libro central

El error `Cannot read properties of null (reading getSheetByName)` ocurre cuando el código intenta utilizar un libro que no se ha abierto. El respaldo anterior de Compras contenía `SPREADSHEET_ID_CENTRAL = "TU_ID_AQUI"` y recurría a `getActiveSpreadsheet()`. En una aplicación web independiente esa llamada puede devolver `null`. Retirar la pantalla de precarga no repara esta conexión.

La corrección abre el archivo por ID, sin depender del libro activo. El valor inicial es el libro central que ya está documentado en PAM: `1qzuGTk_Jvof6OTY2_WPiBjdpITWfeCibv0HNihKGCTA`. Si Compras utiliza otro libro, su propiedad tiene prioridad.

## Aplicar en el proyecto Maestro de Compras

1. En **Configuración del proyecto → Propiedades de secuencia de comandos**, agrega o verifica `COMPRAS_SPREADSHEET_ID`. Su valor debe ser el ID del archivo que contiene `Solicitudes_Pedidos`, `Historico_Pedidos`, `Comentarios_Tickets` y la leyenda de proveedores. En una URL de Sheets es la parte entre `/d/` y `/edit`; no es la URL `/exec` del programa.
2. Reemplaza **Código.gs** con el archivo actualizado de esta carpeta. Conserva todos los demás archivos y las propiedades existentes. La propiedad del paso anterior permanece al reemplazar código o publicar versiones.
3. Publica una **nueva versión de la implementación existente de Compras**, con la misma URL. La cuenta que ejecuta esa implementación debe tener acceso al libro central.
4. En el Portal, abre Compras y pulsa **Reabrir** para cargar la versión nueva. Comprueba que regresen los pedidos y proveedores.

No requiere cambiar `Portal.html`, Ventas o PAM. No copia ni mueve datos, no vacía cachés del servidor y no crea ni elimina hojas. Si el ID o el acceso fallan, el servidor devuelve `COMPRAS_LIBRO_CONFIG` o `COMPRAS_LIBRO_ACCESO`, en lugar de intentar consultar un libro nulo.

## Pruebas

```bash
node Maestro_de_Compras/tests/libro-central.test.js
node Maestro_de_Compras/tests/datos-browser.test.js
```

Las pruebas simulan un entorno web sin libro activo, ejecutan las lecturas reales de pedidos, proveedores y comentarios y verifican la prioridad de la propiedad persistente y los errores de configuración/acceso. No verifican permisos ni datos del archivo privado de producción.
