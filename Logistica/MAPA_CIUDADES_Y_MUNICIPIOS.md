# Ciudades principales y divisiones municipales, sin carreteras

> Actualización posterior: [Paneles y pantalla completa](MAPA_PANELES_Y_PANTALLA_COMPLETA.md) cambia la presentación descrita aquí: Municipios inicia apagado y las etiquetas ya no se ocultan según el zoom. Conserva las fuentes cartográficas de esta guía.

## Instalación

En **Portal RIM**, reemplaza completo únicamente **MapaLogisticaVista.html**, de tipo **HTML**. Guarda y publica una nueva versión de la implementación existente, manteniendo su URL y acceso. Cierra las pestañas anteriores y vuelve a entrar.

No necesitas modificar Scripts del servidor, reimportar datos, cambiar permisos ni crear activadores.

## Funcionamiento

- **Ciudades** está activado inicialmente. La vista general prioriza las ciudades principales y capitales; al seleccionar un estado o acercar aparecen localidades adicionales. La capa reúne 90 referencias de ciudades de Venezuela, incluyendo las ubicaciones ya existentes y lugares de Natural Earth.
- **Municipios** está activado inicialmente, pero sus líneas no cubren toda la vista general. Se muestran al seleccionar un estado de Venezuela o alcanzar suficiente acercamiento, solo para las regiones visibles.
- Las líneas municipales son tenues, se recortan visualmente al estado correspondiente y no interceptan el ratón. Los nombres de las divisiones aparecen con el prefijo **Mun.** cuando existe espacio y suficiente zoom.
- Las etiquetas de ciudades tienen prioridad sobre nombres secundarios. Se ocultan los textos que no caben para evitar superposiciones. Los puntos de las localidades siguen señalando su posición; acercar permite ver más nombres.
- Se pueden ocultar Ciudades y Municipios por separado. No se añadieron carreteras.
- Colombia y China mantienen sus siluetas y su selección como regiones únicas, sin nuevas subdivisiones.
- Se conservan la vista compacta, el arrastre sin selección de texto, el bloqueo/captura del puntero, las rutas dirigidas, los iconos, los permisos y los paneles de pedidos y proveedores.

La imagen aportada se utilizó como referencia visual, sin copiar su fondo, su marca ni sus carreteras. Las posiciones y líneas proceden de datos geográficos. Las divisiones añadidas son **municipales de referencia**, no límites de barrios o parroquias. Su base cartográfica es de 2015, simplificada para visualización; puede reflejar nombres o delimitaciones históricas y no certifica vigencia administrativa o legal.

Las nuevas etiquetas son información visual: no reubican proveedores, no cambian su directorio y no modifican pedidos. Las ubicaciones de proveedores guardadas conservan su prioridad.

## Fuentes y rendimiento

- Municipios: `yencolon/venezuela-geojson`, archivo `municipalities.geojson`, nombre de la base de origen `ba_4189_dpt_municipal_de_venezuela_250000_20150707`. El README de ese repositorio declara licencia MIT; se incluye su copia en `cartografia/README-fuente-municipios.md`.
- Ciudades: Natural Earth, `ne_10m_populated_places_simple`, dominio público, complementado con las referencias de ciudad ya existentes del mapa.
- El manifiesto `cartografia/fuentes-ciudades-municipios.json` registra las fuentes, la versión del archivo municipal, los hashes y el tratamiento aplicado. Se transformó EPSG:4189 a EPSG:4326 y se simplificó la geometría antes de incorporarla al HTML. Las zonas de superposición o sin jurisdicción del archivo no se asignaron arbitrariamente como municipios.
- La capa contiene 335 unidades de referencia tras reunir partes equivalentes. La cantidad refleja el archivo utilizado; no constituye una certificación del padrón municipal vigente.

Todos los datos visuales están incluidos en el HTML. Al seleccionar, desplazar, acercar o activar capas no se descargan mapas ni se hacen consultas adicionales a Google/Sheets. Los límites solo se construyen para los estados necesarios y se reutilizan al mover la vista. El generador opcional `scripts/generar_detalle_geografico.py` requiere Shapely y pyproj durante la preparación; no se instala ni se ejecuta en Apps Script.

## Verificación

Pruebas con datos simulados: datos finitos y claves únicas, capitales en vista general, capa municipal oculta en vista general, 18 divisiones de Aragua y 21 de Miranda según la fuente, puntos de Turmero/Cagua/Villa de Cura, Chacao y Baruta, límites recortados por estado, controles independientes, ausencia de divisiones en Colombia/China y de carreteras, navegación sin RPC ni red, vista laptop/móvil, puntero y arrastre. También se verificó el funcionamiento del Portal.

La vista previa utiliza datos de prueba. Los archivos están preparados para instalar; no se ha publicado una implementación ni modificado tu hoja real.
