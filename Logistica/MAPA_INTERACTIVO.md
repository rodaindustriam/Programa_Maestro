# Mapa interactivo de Logística

## Instalación en Portal RIM

Reemplaza estos archivos completos en el proyecto de Apps Script del **Portal RIM**:

| Archivo | Tipo |
| --- | --- |
| Código | Script (.gs) |
| LogisticaServidor | Script (.gs) |
| Logistica | HTML |

Añade estos dos archivos nuevos, con nombres distintos para evitar la colisión entre Script y HTML:

| Archivo | Tipo |
| --- | --- |
| MapaLogisticaServidor | Script (.gs) |
| MapaLogisticaVista | HTML |

Conserva LogisticaItems y los demás archivos que ya tienes. Guarda y publica una nueva versión de la **implementación existente del Portal**, manteniendo su URL y acceso. Cierra las pestañas anteriores y vuelve a entrar. No necesitas reimportar el Excel, cambiar Compras, activar servicios, agregar permisos OAuth ni crear activadores.

Al abrir Logística se muestra **Mapa en vivo**. Resumen, Pedidos, Ítems en tránsito, Historial y Finanzas siguen disponibles según los permisos del perfil.

## Datos reales y ubicaciones

El mapa utiliza el mismo directorio `Leyenda_Proveedores` de Compras (o su nombre alternativo existente). Código, nombre, ciudad/origen, rubros, contacto y tiempos de entrega se toman de allí; no hay otro directorio de contactos ni proveedores de ejemplo.

Cuando el origen contiene una ciudad reconocida, el pin se sitúa en el **centro aproximado de esa ciudad**. No representa una dirección GPS exacta. Puedes corregir la ubicación mediante **Ubicación · proveedor**: elige una ciudad o introduce las coordenadas reales en Venezuela. La relación se guarda en `Log_Ubicaciones_Proveedores`, una tabla auxiliar creada automáticamente, vinculada al código del proveedor. No cambia su contacto ni duplica el directorio. Si varios proveedores comparten coordenadas, el pin los agrupa y muestra su cantidad; sus fichas individuales permanecen disponibles.

Los proveedores sin ciudad reconocida permanecen pendientes. Colombia y China ahora tienen regiones propias; si solo se conoce el país, se indica ciudad por precisar. Consulta la [ampliación Colombia/China](MAPA_COLOMBIA_CHINA.md). Los demás países continúan fuera del mapa. No se les asigna una capital por suposición. Los usuarios con permiso operador/administrador pueden registrar ubicaciones; Consulta puede observarlas. Los contactos se siguen administrando en Compras.

Las sucursales conservan las posiciones de Maracay, El Tigre y Barquisimeto suministradas en el diseño.

## Tránsito nacional y temporizadores

Solo aparecen los pedidos que están en tránsito en `Solicitudes_Pedidos`. Se respeta el proveedor real asignado a cada ítem y la sucursal de entrega.

El inicio del reloj procede de la última transición **CAMBIO_ESTADO → EN_TRANSITO** en `RIM_Compras_Bitacora`. No se usa la fecha de creación del ticket, la apertura del mapa ni una asignación posterior de proveedor. Si el ticket vuelve a entrar a tránsito, se utiliza el nuevo evento. Si un pedido antiguo carece de ese evento, aparece **Sin fecha de salida**, sin inventar un inicio.

El tiempo previsto utiliza el plazo de entrega del proveedor para la sucursal correspondiente. En intervalos como «1–2 días» se usa el extremo superior. Si no hay un plazo interpretable, se muestra tiempo transcurrido desde la entrada a tránsito. Si se agota el tiempo estimado, el reloj muestra **ETA superada** y no marca el pedido como recibido.

Las rutas requieren ciudad del proveedor y destino reconocidos. Los pedidos sin esos datos siguen en la lista lateral, con su advertencia, aunque no pueda dibujarse su ruta.

## Tránsito internacional

Las órdenes internacionales con estatus **EN TRÁNSITO** se agrupan en los subpaneles superiores **UPS / AVIÓN**, **MARÍTIMO** o **Por clasificar**, según Transporte/agencia y observaciones. Sus iconos y tarjetas ya no cubren el país. Consulta la [corrección de organización visual](MAPA_ORGANIZADO.md). En **Pedidos → Seguimiento** se pueden registrar:

- Sucursal de destino.
- Salida internacional, en hora de Venezuela.
- Días estimados en tránsito.

El reloj incluye días, horas, minutos y segundos. Si no se indican días pero existe una salida y una ETA posterior, se utiliza esa ETA. Para una orden existente que cambia de otro estado a EN TRÁNSITO sin indicar una salida, se registra el momento del cambio; no se reinicia al abrir o refrescar. Las importaciones antiguas conservan la salida desconocida hasta que se complete. La fecha de emisión de la orden no se usa como fecha de embarque.

Los internacionales se consultan en sus subpaneles, sin dibujar posiciones ficticias de aviones o barcos sobre el Caribe. Si falta la sucursal de destino, la orden lo indica. Las órdenes por enviar o recibidas no aparecen como mercancía en tránsito.

## Interacción y consumo

Se conserva el estilo oscuro, la proporción geográfica, la silueta original de las sucursales, los estados seleccionables, zoom y desplazamiento, rutas nacionales, agrupación de marcadores, filtros y capa de ciudades. Los proveedores permanecen ocultos hasta seleccionar un estado o marcar Ver todos los proveedores. El buscador admite proveedor, ciudad y orden. Los detalles abren las fichas existentes del sistema.

La geometría está incluida en el HTML: no se descarga cartografía, D3, TopoJSON ni Tailwind al utilizarlo. Los relojes se actualizan localmente cada segundo mientras el mapa está visible, sin RPC, UrlFetch ni lecturas de Sheets por segundo. Se usa la actualización de datos existente de Logística, aproximadamente cada diez segundos cuando la aplicación está visible, y la bitácora se comparte en caché entre usuarios; una nueva fila invalida la copia. No se añaden activadores de Google ni otro sondeo. Las cargas y guardados normales siguen consumiendo los servicios existentes de Apps Script.

Las rutas son referencias visuales entre ciudades, no rastreo GPS. El tiempo estimado no confirma una recepción. El check de recepción continúa disponible únicamente después de guardar RECIBIDO, y requiere confirmación para enviar al historial. PAM y la búsqueda local del catálogo conservan su funcionamiento.

## Verificación y cartografía

Pruebas de servidor y navegador con datos simulados: transición nacional persistida, asignación posterior sin reiniciar el reloj, días internacionales, ausencia de fechas/ciudades sin datos ficticios, recibidos excluidos, permisos, ubicación idempotente, vista inicial, filtros, estados/zoom, detalles, relojes sin RPC, escritorio y móvil. Regresiones del Portal, recepción/historial, importación, ítems y catálogo compartido.

Cartografía: Natural Earth, dominio público, estados/provincias a escala 1:10m, simplificados para el mapa embebido. Fuente: https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_admin_1_states_provinces.geojson . Se incluyen las entidades nombradas de Venezuela del conjunto de datos; los centros de ciudad son referencias aproximadas. No se muestran límites municipales detallados: el botón Ciudades añade sus puntos y nombres.

Esta entrega prepara el código. No publica implementaciones ni geolocaliza tu directorio real desde las pruebas: al instalarlo leerá los datos existentes y mostrará las ubicaciones que requieran completar.
