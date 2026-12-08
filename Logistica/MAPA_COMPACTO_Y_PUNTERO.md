# Mapa ajustado a la laptop y arrastre con bloqueo del puntero

> Actualización posterior: [Paneles y pantalla completa](MAPA_PANELES_Y_PANTALLA_COMPLETA.md) sustituye el ajuste de altura y los desplazamientos internos descritos aquí. Se conserva el comportamiento del puntero.

## Instalación

En **Portal RIM**, reemplaza completos estos dos archivos, ambos de tipo **HTML**:

1. Logistica.html
2. MapaLogisticaVista.html

Guarda y publica una nueva versión de la implementación existente del Portal, manteniendo la URL y sus opciones de acceso. Cierra las pestañas anteriores y vuelve a entrar. No requiere tocar Scripts del servidor, reimportar datos, cambiar permisos de usuarios ni crear activadores.

## Ajuste al espacio disponible

La vista Mapa en vivo ocupa el alto disponible debajo de la cabecera del Portal. Se compactan el encabezado de Logística, la navegación y los controles. El mapa, su cabecera y el pie permanecen dentro de esa altura, sin tener que bajar por la página para encontrar el pie.

Las listas de proveedores y pedidos se desplazan dentro del panel lateral. Los subpaneles de importaciones tienen su propio límite y desplazamiento; abrirlos no empuja el pie fuera de la pantalla. En pantallas estrechas se distribuyen mapa y lista dentro del espacio disponible. Las secciones Pedidos, Historial, Resumen y demás tablas conservan su presentación y desplazamiento normales.

La proporción geográfica se conserva. Cuando hay menos altura, se muestra menos detalle de etiquetas para evitar choques; puedes acercar el mapa para ver más información. Los iconos mantienen un tamaño legible independiente del zoom.

## Arrastre continuo

Al empezar a arrastrar con el botón izquierdo, se oculta el cursor y se solicita el bloqueo de puntero del navegador (Pointer Lock). Si se permite, el movimiento usa desplazamientos relativos: el cursor no tropieza con la cabecera, el borde del mapa ni el borde de la pantalla.

**Soltar el botón o pulsar Esc** libera el puntero y restaura el cursor. También se cancela al perder el foco, ocultar la pestaña o cerrar el mapa. Un clic simple mantiene su selección normal. No se seleccionan textos y se conservan las correcciones que eliminan recuadros negros.

**Límite del alojamiento:** Google o el navegador pueden rechazar Pointer Lock en un marco que no tenga permitido `allow-pointer-lock`. El código no puede concederse ese permiso dentro del marco de Apps Script. Si se rechaza, conserva la captura de arrastre y oculta el cursor dentro del documento del Portal: puede atravesar la cabecera y los paneles del mismo documento sin seleccionar o activar controles. Esa alternativa no proporciona movimiento infinito más allá de los bordes físicos de la pantalla ni control sobre otros marcos de Google.

No hay diálogos personalizados de permiso ni reintentos continuos. Se realiza un intento por gesto y, si se rechaza, continúa con la alternativa. No se añaden llamadas de Apps Script ni consultas a Sheets al mover el ratón.

## Verificación

Pruebas en Chromium con datos simulados: 1366×768 y 1280×600 con cabecera y pie visibles, subpanel de importaciones abierto sin desplazamiento de página, bloqueo real del puntero y movimiento relativo, cursor oculto, restauración al soltar/Esc, rechazo del bloqueo con captura alternativa, arrastre desde etiquetas y fuera del SVG, buscador editable, países y rutas. Se verificó además el Portal real de pruebas a tamaño laptop y el retorno al diseño normal al abrir Pedidos.

Los archivos están preparados para instalar; no han publicado una versión ni modificado tu hoja real.
