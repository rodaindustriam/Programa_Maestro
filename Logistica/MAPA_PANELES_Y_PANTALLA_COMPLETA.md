# Paneles completos y pantalla completa

## Instalar en Portal RIM

Reemplaza completos estos dos archivos, ambos de tipo HTML:

1. `Logistica.html`
2. `MapaLogisticaVista.html`

Guarda y publica una nueva versión de la implementación existente del Portal, conservando su URL y opciones de acceso. Cierra las pestañas anteriores y entra otra vez. No hace falta modificar el servidor, reimportar hojas, cambiar permisos ni crear activadores.

## Presentación

- UPS / AVIÓN y MARÍTIMO muestran tarjetas completas en una cuadrícula adaptable, sin desplazamientos dentro de la lista ni del subpanel. Abrirlos empuja el mapa hacia abajo; se recorre la página principal para continuar.
- El panel derecho es más ancho, con controles y textos mayores. Su lista conserva un único desplazamiento propio para no alargar indefinidamente el mapa. En móvil pasa debajo del mapa.
- **Pantalla completa** amplía el conjunto dentro del documento del Portal, con una cabecera que mantiene visible el botón de salida. No utiliza la pantalla completa nativa del sistema. Si Google aloja el Portal en un marco, ocupa el espacio de ese marco y no puede cubrir la interfaz externa del navegador.
- **Salir de pantalla completa** o Esc restaura la ubicación y el desplazamiento anteriores. Si Esc se pulsa mientras se arrastra, primero libera el puntero; al volver a pulsarlo sale de la vista ampliada. Cambiar de sección también cierra esa vista.
- Ciudades inicia activado y Municipios desactivado. La selección del estado sigue delimitando los datos que se consultan en el mapa.
- El control **Nombres** permite ocultar o mostrar las etiquetas. Los puntos e indicadores permanecen. Municipios y Ciudades tienen sus propios controles.
- El zoom, las colisiones entre textos y el centrado ya no eliminan automáticamente etiquetas de las capas activas. Los elementos fuera del área visible quedan recortados por el marco del mapa: desplaza o utiliza Vista general para recuperarlos. Los grupos conservan sus contadores y sus detalles en el lateral.

La cartografía, los filtros, la ampliación y los temporizadores funcionan en el navegador con los datos ya cargados. Estas interacciones no añaden consultas a Google ni a Sheets. Los controles de actualización y guardado mantienen su funcionamiento habitual.

## Comprobación

Pruebas de navegador con datos simulados: cuatro pedidos aéreos y cuatro marítimos, tarjetas completas sin scroll anidado, lateral ancho, Municipios apagado al entrar, etiquetas estables al acercar, filtros sin RPC adicional, ampliación y restauración con Esc, vista móvil y arrastre del puntero. También se verificó la integración del Portal.

Esta guía sustituye la presentación compacta y las reglas progresivas de etiquetas de las guías anteriores. Los archivos están preparados para instalar; no se ha publicado una implementación ni modificado las hojas reales.
