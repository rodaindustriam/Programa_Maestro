# Desplazar el mapa sin seleccionar textos ni mostrar recuadros

En **Portal RIM**, reemplaza completo únicamente **MapaLogisticaVista.html** (archivo de tipo HTML). Guarda y publica una nueva versión de la implementación existente, manteniendo su URL. Cierra las pestañas anteriores del Portal y vuelve a entrar.

No se cambia ningún archivo del servidor, dato, permiso, activador o configuración de Compras.

- Los nombres de estados/ciudades, etiquetas y demás información del mapa no se seleccionan ni se arrastran como texto.
- Mantener el botón izquierdo y mover el ratón desplaza el mapa. Se conserva el arrastre aunque el puntero salga del dibujo hasta soltar el botón.
- Al soltar después de arrastrar, el gesto no se interpreta como un clic de selección de estado o proveedor. Un clic simple mantiene su función de selección.
- Se elimina el marco rectangular de enfoque de los elementos SVG, que podía verse negro con borde claro alrededor de un estado.
- Se elimina la tarjeta negra flotante de selección. La información de proveedores y pedidos sigue disponible en el panel lateral y en Detalles. Los avisos de selección se conservan para lectores de pantalla sin un recuadro visual.
- El buscador y los campos editables mantienen su edición y selección de texto. Los controles fuera del dibujo conservan su indicador de enfoque para teclado.
- No se añaden llamadas al servidor ni se cambia el funcionamiento de los relojes, países, proveedores o rutas.

Verificación de navegador con datos simulados: arrastre iniciado sobre el nombre Guárico, movimiento fuera del SVG con el botón sostenido, ausencia de selección de texto y selección accidental del estado, clic simple posterior, ausencia del marco y tooltip negro y edición del buscador. También se verificaron los filtros y detalles del mapa.

El archivo está preparado para instalar; no publica automáticamente una implementación.
