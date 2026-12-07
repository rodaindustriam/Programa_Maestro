# Mapa organizado: importaciones en paneles y proveedores por selección

## Instalar esta corrección

En el proyecto **Portal RIM** reemplaza completos:

| Archivo | Tipo |
| --- | --- |
| MapaLogisticaVista | HTML |
| MapaLogisticaServidor | Script (.gs) |

Conserva los demás archivos del paquete anterior. Guarda y publica una nueva versión de la implementación existente del Portal, sin cambiar su URL o acceso. Cierra las pestañas antiguas y vuelve a entrar. No necesitas reimportar datos, cambiar permisos, crear activadores ni modificar Compras.

## Cambios visuales

- **UPS / AVIÓN** y **MARÍTIMO** son botones en la parte superior del mapa con el número de órdenes. Cada uno abre un subpanel con proveedor, orden, destino, temporizador y detalles. Se muestra un grupo cada vez y se puede cerrar. Los aviones, barcos y sus tarjetas ya no se dibujan sobre Venezuela.
- El transporte se toma primero de **Transporte / agencia** y luego de las observaciones del pedido. UPS, avión y aéreo se agrupan como aéreo; marítimo, barco y buque como marítimo. Las órdenes sin un dato reconocible se muestran en **Por clasificar**, sin asignarlas a un avión por defecto. Se corrigen desde **Pedidos → Seguimiento → Transporte / agencia**.
- Los proveedores están **ocultos al abrir**. Al seleccionar un estado aparecen únicamente los de ese estado. **Ver todos los proveedores** permite mostrarlos en conjunto. Al desmarcarlo vuelve a aplicarse el estado seleccionado; si no hay estado, no se muestran. La búsqueda no activa proveedores que siguen ocultos.
- El panel derecho tiene dos opciones claras: **Envíos nacionales**, con sus relojes y detalles, y **Proveedores**, con las fichas del estado o del filtro general. Las importaciones se consultan en sus paneles superiores.
- Las tres sucursales recuperan la silueta del diseño original: marcador oscuro con edificio interior, Maracay en dorado y las sucursales en azul, con sus nombres.
- Pines y vehículos mantienen su tamaño visual al acercar, en lugar de crecer con el mapa. El zoom alcanza 24 aumentos, tiene botones +/− y sigue permitiendo rueda, desplazamiento y selección por estado.
- Los marcadores cercanos se agrupan según su distancia en pantalla. Al acercar, se separan cuando sus ubicaciones son distintas. Si coinciden exactamente o quedan junto a una sucursal, se muestra un contador y sus fichas se consultan en el panel. No se inventan coordenadas para repartirlos por el mapa.
- Los nombres de estados y ciudades evitan colisiones entre sí y reservan espacio para las sucursales. **Ciudades** añade los nombres que caben en la vista actual; aparecen más al acercar.
- Las rutas nacionales ya no tienen tarjetas permanentes con órdenes y relojes encima. Su información permanece en el panel derecho y en Detalles.

Los relojes, la clasificación, los filtros y el zoom funcionan en el navegador usando la carga de datos existente. No se añaden llamadas por segundo, descargas de mapas ni consultas externas. Se conservan permisos, recepción por check únicamente tras guardar RECIBIDO, historial, ítems y costos.

## Verificación

Pruebas con datos simulados: inicio sin pines; selección exclusiva de Aragua; mostrar/ocultar todos; tamaño estable del marcador al aumentar zoom; sucursales; cero aviones sobre el país; separación de UPS y marítimo; pedidos sin clasificar; edición de ubicación; detalles; relojes sin RPC; escritorio y móvil. También se verificaron el Portal, los permisos y la recepción con historial.

La corrección está preparada para instalar; estas pruebas no han publicado cambios en tu Portal ni modificado tu hoja real.
