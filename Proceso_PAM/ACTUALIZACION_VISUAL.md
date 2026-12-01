# Proceso PAM · Diseño Portal RIM

## Aplicar a la instalación existente

1. Abre el proyecto de Apps Script **RIM - Proceso PAM**.
2. Reemplaza todo el contenido del archivo HTML `PAM` con `PAM.html` de este repositorio.
3. Guarda y actualiza la aplicación web con una nueva versión de su implementación actual.
4. Abre la aplicación actualizada y recarga la página.

Solo se reemplaza `PAM.html`. No es necesario cambiar `Código.gs`, `PerfilesDemo.gs`, el manifiesto, propiedades ni pestañas de Google Sheets. Para la primera instalación, sigue `INSTALACION.md`.

## Apariencia

- Fondo con resplandor y planos diagonales común a Portal RIM, Ventas y Compras.
- Cabecera grafito, identidad RIM y acento ámbar propio de PAM.
- Navegación clara entre D.R.D. y Procura y Data, respetando su visibilidad por perfil.
- Tarjetas, filtros, formularios, ventanas y botones con mayor legibilidad y espaciado común.
- Colores de estado conservados: PAM/Procura en ámbar, Procesando/Data en azul y Ya disponible en verde.
- Adaptación a escritorio y móvil, con formularios legibles desde 320 píxeles.

## Alcance y verificación

Los bloques de JavaScript y todos los identificadores del HTML permanecen idénticos a la versión anterior. La selección de proveedores, fórmulas, datos, permisos de demostración y lógica del flujo no cambiaron.

Se ejecutó la prueba funcional existente de D.R.D.: segregación por embudo, proyección sin costos para Ventas, perfiles de prueba, confirmación, recuperación de envíos, Procura, Data, fórmulas de detal, publicación y pase simulado a Ya disponible. Se comprobaron también el tablero y el formulario en anchos de 1440, 1024, 768, 390 y 320 píxeles con datos de prueba.

PAM continúa en modo de prueba: los perfiles son simulados, la implementación debe conservar acceso «Solo yo», la publicación se realiza en el catálogo PAM de prueba y Kommo sigue sin conexión. Esta actualización no añade autenticación real ni integración con Portal RIM.
