# Colombia, China, dirección de rutas y entrada animada de proveedores

## Instalación

En **Portal RIM**, reemplaza completos **MapaLogisticaServidor.gs** (Script) y **MapaLogisticaVista.html** (HTML). Conserva los demás archivos. Publica una nueva versión de la implementación existente del Portal, manteniendo su URL y opciones de acceso. Cierra las pestañas antiguas y vuelve a entrar.

No se requiere reimportar datos, ejecutar una migración, agregar permisos OAuth, crear activadores ni cambiar Compras. Las ubicaciones previas y los registros de pedidos se conservan.

## Colombia y China

- **Colombia** ocupa su posición real junto a Venezuela y es una sola región seleccionable, sin divisiones departamentales. Se amplió el encuadre para incluirla completa, con la misma proyección geográfica de Venezuela.
- **China** es una sola región en un recuadro separado, arriba a la derecha. Su escala es independiente y está indicada. Esto permite representar sus proveedores y conexiones sin convertir el mapa en una vista mundial ni deformar Venezuela.
- Un proveedor cuyo origen diga **Colombia** o **China** aparece en ese país. Si no tiene ciudad, se agrupa en una referencia aproximada del país con la indicación **ciudad por precisar**. No se afirma que esté ubicado en Bogotá o Pekín.
- Cuando la ciudad se reconoce, se usa su centro aproximado. Se añadieron, entre otras, Bogotá, Medellín, Cúcuta, Cali, Barranquilla, Cartagena y Bucaramanga; y ciudades chinas como Guangzhou, Shanghái, Shenzhen, Pekín y Ningbo.
- Las ubicaciones manuales tienen prioridad. En **Ubicación**, selecciona una ciudad del país o escribe la ciudad y coordenadas. Para Colombia o China, el campo Estado debe indicar **Colombia** o **China**. Se validan las coordenadas según el país; ya no se rechazan por estar fuera de Venezuela.
- Los proveedores siguen ocultos hasta seleccionar una región o marcar **Ver todos los proveedores**. Seleccionar Colombia o China muestra sus proveedores y pedidos asociados en el panel derecho.

El vínculo de una orden internacional con un proveedor utiliza su código o una coincidencia inequívoca del nombre del directorio, ignorando puntuación y espacios. Si no se encuentra una coincidencia, revisa **Pedidos → Seguimiento → Proveedor** y selecciona el nombre del directorio. No se asigna un país por parecido entre nombres. Los pedidos sin un destino conocido permanecen en la lista, sin inventar una llegada a Maracay; completa su Sucursal de destino cuando corresponda.

## Rutas y camiones

Las líneas tienen una flecha discreta que indica **origen → destino**. Los camiones giran y miran en ese sentido, manteniendo su dibujo derecho incluso cuando se dirigen al oeste. Las fichas también muestran en texto la ciudad/país de origen y la sucursal de destino.

La sección **Envíos de Compras** incluye los tickets en tránsito de Compras con su proveedor real, incluidos los que parten de Colombia. Conserva el temporizador basado en la bitácora de entrada a EN_TRANSITO.

Las importaciones conservan los subpaneles superiores **UPS / AVIÓN**, **MARÍTIMO** y **Por clasificar**. Sus conexiones dirigidas se dibujan cuando se selecciona el país de origen o se abre el grupo de transporte correspondiente. No se añaden tarjetas flotantes ni aviones grandes encima del país. Un enlace desde el recuadro de China es esquemático: no representa una distancia proporcional, la ruta real del avión/barco ni una posición GPS.

Si origen y destino tienen las mismas coordenadas de referencia —por ejemplo, proveedor y sucursal en Maracay— no se dibuja un bucle ficticio. El pedido permanece en la lista y en el contador de la sucursal.

## Animación y rendimiento

Los pines o grupos que aparecen al seleccionar una región o cambiar filtros entran con una transición breve de desplazamiento, escala y opacidad. No se reinicia la animación cuando una actualización conserva los mismos pines. Se respeta la preferencia del navegador de reducir movimiento.

Se mantienen el agrupamiento por cercanía, los iconos compactos al acercar, el historial, los permisos y el check de recepción. La geometría de ambos países está incorporada en el HTML: no hay descargas de mapas, geocodificación externa ni llamadas adicionales por segundo para animaciones o relojes.

## Verificación y cartografía

Pruebas con datos simulados: un solo contorno seleccionable por país, Colombia junto a Venezuela, China en recuadro, proveedores sin ciudad identificados como aproximados, ciudades conocidas y ubicaciones editables por país, permisos e idempotencia, Colombia→Maracay desde Compras y China→Maracay desde importaciones, dirección este/oeste de camiones, flechas, animación, filtros, relojes sin RPC y vista móvil. También se verificó la regresión del mapa y del Portal.

Se usa la misma cartografía pública de Natural Earth del mapa anterior, uniendo sus geometrías para quitar límites internos de Colombia y China. El script opcional `scripts/generar_geografia_mapa.py` reproduce la geometría a partir del GeoJSON de Natural Earth y requiere Shapely solo durante la preparación; no se instala en Apps Script ni forma parte del funcionamiento del Portal.

Esta entrega prepara archivos para instalar. Las pruebas no publican implementaciones ni modifican tu hoja real.

**Visibilidad de las siluetas:** Colombia y China tienen relleno gris permanente y borde claro, independientes de los datos y los filtros. Ver en mapa encuadra el país completo. Ver [corrección de visibilidad](PAISES_SIEMPRE_VISIBLES.md).
