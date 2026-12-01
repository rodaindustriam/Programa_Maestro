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

Los bloques de JavaScript y todos los identificadores del HTML se conservaron idénticos a la versión anterior. No se modificaron precios, permisos, acceso Google, cálculo de entregas, texto de cotizaciones ni generación del PDF. La sesión común del portal queda para una integración posterior.

Se verificaron localmente catálogo, búsqueda, medidas, cotización, solicitudes, panel y calculadora con datos de prueba, en anchos de 1440, 1024, 390 y 320 píxeles. Pasaron también las pruebas existentes de filtros, calculadora, notificaciones y tabla del panel.

Dos pruebas históricas del entorno (`probar_periodos.js` y la parte de navegador de `probar_abiertos.js`) conservan expectativas anteriores al panel actual: conteos por creación y un desglose con `details`, respectivamente. Se reprodujeron los mismos fallos con la versión previa a esta actualización. La prueba actual de la tabla del panel sí pasó; la parte de servidor de pedidos abiertos también pasó. Estos scripts de comprobación son archivos de trabajo del entorno y no forman parte del despliegue de Apps Script.

La comprobación con Google y los datos reales se realiza después de actualizar la implementación en Apps Script.
