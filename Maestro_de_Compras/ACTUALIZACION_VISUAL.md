# Compras · Diseño Portal RIM

## Instalar

1. Abre el proyecto de Apps Script **RIM - Módulo Compras**.
2. Sustituye todo el contenido de `Compras.html` por el archivo de este repositorio.
3. Guarda los cambios y actualiza la implementación de la aplicación web con una nueva versión. Mantén su configuración de acceso actual.
4. Abre la aplicación actualizada y recarga la página.

Para este cambio no es necesario modificar `Código.gs`, `SeguridadCompras.gs`, `GestionCompras.gs`, `appsscript.json` ni las propiedades del script.

## Diseño

- Fondo con resplandor y planos diagonales inspirado en Portal RIM.
- Cabecera grafito con identidad RIM y verde de Compras en los acentos y acciones.
- Navegación separada en Resumen, Pedidos, Histórico y Proveedores. Resumen corresponde a la vista anteriormente llamada Dashboard.
- Tarjetas, filtros, tablero, directorio, acceso y ventanas con tipografía, bordes y espaciado comunes.
- En móvil, navegación en dos columnas y filtros ajustados al ancho. El tablero conserva su desplazamiento horizontal para recorrer las cinco etapas.

## Alcance y comprobaciones

Los bloques de JavaScript y los identificadores del HTML se conservaron idénticos a la versión anterior. No se modificaron las operaciones, las reglas de negocio, la autenticación, los permisos ni los datos de Google Sheets. La sesión central del portal se implementará por separado.

Se comprobaron localmente navegación, filtros, representación de las cinco etapas, directorio y formulario de proveedores, histórico y mensajes por etapa, con datos de prueba y anchos de 1440, 1024, 390 y 320 píxeles. También se ejecutó la prueba existente de mensajes para proveedores. La comprobación con los datos reales se realiza después de actualizar la implementación en Apps Script.
