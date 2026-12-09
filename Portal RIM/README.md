# Portal RIM

Entrada de Apps Script para Ventas, Compras y Proceso PAM con una sesión central recordada y configurable (30 días de forma inicial). Conserva la identidad visual aprobada: cabecera grafito, azul corporativo, fondo con resplandor e iconos por aplicación.

- `Portal.html`: interfaz funcional del Portal. Abrir aplicaciones mantiene sus iframes y el estado de trabajo al cambiar de icono.
- `index.html`: copia del mismo HTML para respaldo; necesita ejecutarse desde Apps Script para autenticar y abrir aplicaciones reales.
- `Código.gs`: entrada web, catálogo de aplicaciones y preparación de sus conexiones.
- `SeguridadPortal.gs`: identidad Google y directorio de accesos.
- `ConexionModulos.gs`: pases de acceso de un uso y validación central de sesiones.
- `appsscript.json`: manifiesto inicial privado. La guía explica el acceso requerido para la conexión entre servidores.

**Corrección de precarga por PAM y giro centrado:** [CORRECCION_PRECARGA_PAM.md](CORRECCION_PRECARGA_PAM.md). Sólo requiere actualizar `Portal.html`.

**Configuraciones, usuarios y recuperación de datos:** [ACTUALIZACION_CONFIGURACIONES.md](ACTUALIZACION_CONFIGURACIONES.md). Incluye la lista de archivos que se deben actualizar en los cuatro proyectos.

**Cabecera única y precarga inicial:** [ACTUALIZACION_INTEGRADA.md](ACTUALIZACION_INTEGRADA.md). Si ya utilizas el Portal, aplica esta actualización sobre las mismas implementaciones.

**Trello de Data (inicialmente Kelvin y Paul):** [conexión del tablero de Data](../Trello/README.md). El adaptador se instala en el mismo proyecto del Portal y no participa en la precarga obligatoria.

Instalación y propiedades: [INSTALACION.md](INSTALACION.md).

**Actualización del directorio único y datos del 03-12-2026:** [guía de actualización](../Logistica/ACTUALIZACION_DIRECTORIO_Y_EXCEL.md).

**Logística e Inventario:** [instalación e importación inicial](../Logistica/INSTALACION.md). App nativa con tránsito internacional, lectura del tránsito nacional de Compras, proveedores y cuentas por pagar. Usa tablas propias `Log_` en el libro central; no modifica los pedidos de Compras. Los permisos determinan los iconos y el acceso financiero.

Prueba de servidor sin dependencias: `node 'Portal RIM/tests/sso.test.js'`.
Prueba opcional de navegador con Playwright y Chromium: `node 'Portal RIM/tests/browser.test.js'`. Usa servicios simulados y guarda capturas en el directorio temporal. Puede configurarse `CHROMIUM_PATH` y `RIM_ARTIFACT_DIR`.

**Salida de precarga bloqueada y diagnóstico desde el Portal:** [CORRECCION_BLOQUEO_PRECARGA.md](CORRECCION_BLOQUEO_PRECARGA.md). Actualiza `Portal.html` y `ConexionModulos.gs`.

**Contingencia temporal sin PAM:** [PAUSA_TEMPORAL_PAM.md](PAUSA_TEMPORAL_PAM.md). Entrada directa al Portal, pausa reversible sin quitar permisos.

**PAM: sondeo por uso e interacción:** [instalación](../Proceso_PAM/SONDEO_POR_ACTIVIDAD.md). `Portal.html` avisa cuándo PAM queda oculto, también con los marcos intermedios de Apps Script.

**Ítems en tránsito y costos de importación por orden:** [guía](../Logistica/ITEMS_EN_TRANSITO.md). Catálogo compartido con Ventas, cantidades consolidadas, detalle de piezas/envío y permisos de costos.

**Búsquedas sin llamadas por producto:** [instalación del catálogo local compartido](../Logistica/CATALOGO_LOCAL_COMPARTIDO.md). Reutiliza el catálogo ya cargado por Ventas; incluye los archivos que actualizar en ambos proyectos.

**Estatus único y recepción con historial:** [instalación y uso](../Logistica/ESTATUS_E_HISTORIAL.md). Confirmación manual de recibidos anteriores, exclusión del tránsito y conservación de detalle por orden.

**Mapa de tránsito como vista inicial:** [instalación y funcionamiento](../Logistica/MAPA_INTERACTIVO.md). Directorio compartido, rutas nacionales desde la bitácora de Compras, aviones internacionales y relojes locales sin llamadas por segundo.

**Organización del mapa:** [corrección visual](../Logistica/MAPA_ORGANIZADO.md). Importaciones por avión/barco en subpaneles, proveedores ocultos hasta seleccionar estado o mostrar todos, sucursales del diseño original y marcadores compactos al acercar.

**Colombia y China en el mapa:** [instalación](../Logistica/MAPA_COLOMBIA_CHINA.md). Regiones sin subdivisiones, proveedores por país, rutas dirigidas y camiones orientados, con animación de entrada sin llamadas adicionales.

**Mapa compacto y arrastre continuo:** [instalación y límites del navegador](../Logistica/MAPA_COMPACTO_Y_PUNTERO.md). Cabecera y pie dentro de la laptop; bloqueo de puntero con captura alternativa.

**Ciudades y divisiones municipales:** [instalación y fuentes](../Logistica/MAPA_CIUDADES_Y_MUNICIPIOS.md). Capas progresivas de ciudades y límites municipales de referencia, sin carreteras ni consultas al navegar.

**Presentación actual del mapa:** [paneles completos y pantalla completa](../Logistica/MAPA_PANELES_Y_PANTALLA_COMPLETA.md). Importaciones sin desplazamientos internos, lateral más ancho, Municipios apagado inicialmente y etiquetas controladas por filtros. Esta presentación sustituye el ajuste compacto y la ocultación progresiva de etiquetas de las guías anteriores.

**PAM con el catálogo compartido:** [instalación e imágenes de referencia](../Proceso_PAM/CATALOGO_COMPARTIDO_E_IMAGENES.md). El Portal entrega a PAM la misma copia utilizada por Logística, con filas de origen y sin compartir precios.
