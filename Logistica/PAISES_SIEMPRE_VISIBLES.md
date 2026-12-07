# Siluetas permanentes de Colombia y China

En **Portal RIM**, reemplaza completos **MapaLogisticaVista.html** (HTML) y **MapaLogisticaServidor.gs** (Script) con los archivos incluidos. El cambio funcional de esta corrección está en el HTML; se incluye el servidor compatible para evitar una mezcla de versiones.

Guarda, publica una **nueva versión de la implementación existente** del Portal, conservando su URL y acceso. Cierra las pestañas antiguas y vuelve a entrar. No hay que reimportar datos ni cambiar permisos.

- Colombia tiene su contorno completo, relleno gris y borde claro, sin departamentos internos.
- China tiene su silueta gris en el recuadro independiente, con su nombre y escala indicados.
- Ambos países se dibujan aunque no tengan proveedores ni pedidos, aunque los proveedores estén ocultos o se aplique una búsqueda. Los filtros afectan los pines y las fichas, no la existencia de los países.
- Al seleccionar un país se aclara su relleno, sin sustituirlo por el parpadeo azul de los estados de Venezuela.
- «Ver en mapa» para un proveedor de Colombia o China encuadra el país completo. Se elimina el zoom fijo de 18 aumentos que podía dejar únicamente el pin en pantalla. Puedes acercarte después con + o la rueda.

Se comprobó en navegador que ambas siluetas existen y tienen relleno gris sin proveedores de esos países; que siguen presentes con filtros y que el encuadre por proveedor mantiene el contorno completo dentro de la vista. También se probaron los proveedores, rutas dirigidas, temporizadores sin nuevas llamadas y vista móvil.

La imagen de vista previa utiliza datos de prueba; no muestra tu hoja real. Estos archivos no se publican automáticamente en tu Portal.
