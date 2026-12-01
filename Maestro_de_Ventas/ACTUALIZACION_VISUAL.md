# Ventas · Diseño Portal RIM

## Instalar

1. Abre el proyecto de Apps Script de **Maestro de Ventas**.
2. Reemplaza todo el contenido de `Index.html` por el archivo de este repositorio.
3. Guarda y actualiza la aplicación web con una nueva versión de su implementación actual.
4. Abre la aplicación actualizada y recarga la página.

Esta actualización no requiere modificar archivos `.gs`, `appsscript.json`, propiedades del script ni pestañas de Google Sheets.

## Diseño

- Fondo con resplandor y planos diagonales común a Portal RIM y Compras.
- Cabecera grafito, marca RIM y azul característico de Ventas.
- Acciones y selector de almacén sobre una barra clara; búsqueda y medidas con mayor contraste.
- Tarjetas de productos más legibles, acciones con acentos suaves, indicación explícita de falta de stock y distintivo dorado para originales.
- Tratamiento visual común para cotizador, solicitudes, seguimiento, ventanas, panel de ventas y calculadora BCV.
- Adaptación de los controles a escritorio y móvil.

## Alcance y verificación

No se modificaron precios, permisos, acceso Google, cálculo de entregas, texto de cotizaciones ni generación del PDF. Los ajustes de JavaScript se limitan a la presentación de identidad, selección de almacén, avisos de guardado y selección de las etapas visibles en Seguimiento. La sesión común del portal queda para una integración posterior.

Se verificaron localmente catálogo, búsqueda, medidas, cotización, solicitudes, panel y calculadora con datos de prueba, en anchos de 1440, 1024, 390 y 320 píxeles. Pasaron también las pruebas existentes de filtros, calculadora, notificaciones y tabla del panel.

Dos pruebas históricas del entorno (`probar_periodos.js` y la parte de navegador de `probar_abiertos.js`) conservan expectativas anteriores al panel actual: conteos por creación y un desglose con `details`, respectivamente. Se reprodujeron los mismos fallos con la versión previa a esta actualización. La prueba actual de la tabla del panel sí pasó; la parte de servidor de pedidos abiertos también pasó. Estos scripts de comprobación son archivos de trabajo del entorno y no forman parte del despliegue de Apps Script.

La comprobación con Google y los datos reales se realiza después de actualizar la implementación en Apps Script.

## Ajustes de organización y contraste

- Usuario en la esquina superior derecha de la cabecera. Los controles de acceso Google continúan disponibles allí cuando no hay sesión.
- Eliminación del botón de cerrar sesión de la interfaz, según lo solicitado; la expiración y las comprobaciones de sesión existentes se mantienen. Esto no implementa inicio de sesión unificado.
- Panel de ventas e historial de cotizaciones junto al título, sustituyendo el icono decorativo del carrito.
- Guardado y recuperación del borrador en segundo plano, sin textos de confirmación.
- Eliminación del texto duplicado «Almacén visible». La selección de almacén se identifica con contraste, un punto verde y `aria-pressed`.
- Restauración del acabado púrpura del botón de IA y mayor contraste en acciones de pedidos y cotización.
- Eliminación del separador gris de navegación. Las etapas de Seguimiento se presentan en dos columnas, sin barra horizontal.
- Seguimiento de Ventas limitado a Pendientes, Emitiendo O.C., En tránsito y Recibido. Se retiraron los accesos a Despachados, Rechazados y Todos. Los datos y el panel administrativo conservan sus estados internos.
- Las notificaciones de estados activos abren su etapa y ticket. Si el ticket ya fue despachado o rechazado, se informa que dejó de pertenecer al seguimiento activo y no se habilita una etapa retirada.

Se comprobaron esos cambios con datos de prueba, incluido el guardado local del borrador sin mensaje visible y la selección de almacén en escritorio y móvil. Solo se reemplaza `Index.html` para instalar esta revisión.
