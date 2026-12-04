> **Ítems y costos por orden:** la versión actual requiere también el Script nuevo `LogisticaItems`. Consulta [ITEMS_EN_TRANSITO.md](ITEMS_EN_TRANSITO.md) para instalar los cinco archivos del Portal.

> **Actualización posterior:** [directorio único de Compras y Excel actualizado](ACTUALIZACION_DIRECTORIO_Y_EXCEL.md). Sustituye las indicaciones de esta guía sobre el directorio independiente y añade conciliación e historial.

# Logística e Inventario · Portal RIM

Aplicación nativa del Portal existente: conserva su cabecera, sesión y estética, sin otra implementación ni URL. El código no incluye datos comerciales del Excel: el repositorio es público. El archivo privado `logistica-datos-iniciales.json` se entrega por separado para cargarlo en el libro central.

## Actualizar el proyecto del Portal

1. Sustituye `Código.gs`, `Portal.html`, `ConfiguracionPortal.gs` y `Configuracion.html` con las versiones de `Portal RIM/`.
2. Añade un archivo **Script** llamado `LogisticaServidor` con `LogisticaServidor.gs`, y un archivo **HTML** llamado `Logistica` con `Logistica.html`. Los nombres son distintos para evitar el conflicto de nombres de Apps Script. Conserva los otros archivos existentes del Portal.
3. En `appsscript.json`, agrega `https://www.googleapis.com/auth/spreadsheets` a `oauthScopes`. El manifiesto del repositorio incluye este permiso. Conserva los ajustes actuales de acceso de tu implementación; no los reemplaces por el acceso inicial privado del manifiesto de ejemplo.
4. El destino predeterminado es el mismo libro central usado por las interfaces. Si tu instalación utiliza otro libro, define su ID en la propiedad de secuencia de comandos `LOGISTICA_SPREADSHEET_ID`. Este libro debe contener `Solicitudes_Pedidos` para mostrar Nacional. La cuenta propietaria del Portal necesita acceso de edición.
5. Desde el editor, con la cuenta propietaria, ejecuta una vez `prepararLogisticaRIM` y autoriza el nuevo permiso de Google Sheets. Crea solamente las tablas propias `Log_`; no altera Ventas, Compras ni PAM.
6. Publica una **nueva versión de la implementación existente del Portal**, conservando su URL. No hace falta actualizar los proyectos de Ventas, Compras o PAM para instalar Logística.
7. Entra como propietario, abre **Logística e Inventario → Cargar datos iniciales** y selecciona el JSON privado entregado. Confirma la carga y espera la confirmación del envío. Se incorporan **9 pedidos, 7 proveedores, 5 facturas, 16 opciones de catálogo y 801 celdas originales**. Repetir el mismo archivo no duplica los datos ni sobrescribe las ediciones posteriores. Una importación interrumpida se puede reintentar.
8. En **Configuraciones → Usuarios**, habilita Logística y el perfil para cada correo. La cuenta propietaria conserva administración y finanzas. Los demás usuarios reciben únicamente los permisos asignados.

El archivo de datos está preparado; no se ha escrito en la hoja de producción desde este entorno. La carga del paso 7 realiza esa escritura.

## Funciones y permisos

- **Resumen:** indicadores de tránsito, ETA vencida, próximos a llegar (hasta tres días), en tiempo y sin ETA; distribución por marca/proveedor y lista de atención.
- **Pedidos:** Internacional / Nacional / Todos, búsqueda, nuevas órdenes internacionales, seguimiento, guía, transporte, fechas, notas y estado. Recibido en almacén conserva el historial y deja de contarse en tránsito.
- **Nacional:** se obtiene de los pedidos en tránsito de Compras, agrupados por ticket, proveedor real y destino. Incluye productos y cantidades. Los cambios de estado se hacen en Compras; Logística guarda su ETA, guía, transporte y observaciones sin duplicar ni modificar esos pedidos. Si el usuario tiene acceso a Compras puede abrirla desde el seguimiento.
- **Proveedores:** contacto, RIF, correo, teléfono y condiciones de pago. Se admiten nombres históricos que no estén en el directorio, tal como ocurre en el archivo original.
- **Cuentas por pagar:** facturas, vencimientos, saldo, días vencidos y abonos acumulados. **Estado de cuenta:** detalle por proveedor y antigüedad de saldos (al día, 1–30, 31–60 y más de 60 días). Los importes conservan el símbolo `$` original; no se realiza conversión ni se asigna una moneda ISO que el Excel no especifica. Las cuentas son globales: no se inventa una relación entre factura y pedido nacional/internacional que no existe en el origen.
- **Catálogos:** estatus, marcas y condiciones de pago editables; las opciones inactivas dejan de sugerirse. Los valores originales, incluidos nombres escritos de forma distinta, se conservan.
- **Exportar CSV**, impresión del estado de cuenta y actualización manual. La app consulta cambios aproximadamente cada diez segundos mientras está abierta; no refresca un formulario en edición.

**Consulta:** lectura. **Operador:** registro y edición operativa. **Administrador de Logística:** además administra catálogos e importación. **Acceso financiero** es un permiso separado: permite ver facturas/estados de cuenta; para registrar o abonar también se necesita Operador o Administrador. Importar el Excel completo requiere Administración y acceso financiero porque contiene facturas. Los controles se verifican en el servidor, no solo en pantalla.

Los envíos guardan una operación identificada en el navegador antes de cerrarse el formulario y se ejecutan en segundo plano. El aviso distingue envío en curso, confirmado y por revisar; reintentar usa la misma operación. El servidor controla versiones y evita repetir órdenes, proveedores, facturas o abonos por una respuesta perdida. Un conflicto necesita revisión; una modificación no confirmada no se muestra como un guardado definitivo.

## Conservación del Excel

Las tablas de trabajo usan `Log_Pedidos_Internacionales`, `Log_Proveedores`, `Log_Facturas`, `Log_Catalogos` y `Log_Seguimiento_Nacional`. `Log_Operaciones` conserva las operaciones y su autor; `Log_Importaciones` el estado de cada carga; `Log_Origen_Excel` conserva hoja, celda, valor y fórmula original como texto inerte. Los cálculos del programa sustituyen las fórmulas de presentación del Excel. No se ejecutan macros ni instrucciones incluidas en el documento.

Para preparar otra copia del archivo sin publicar sus datos:

```sh
python Logistica/tools/preparar_importacion.py '/ruta/Pedidos en Transito.xlsx' '/ruta/privada/logistica-datos-iniciales.json'
```

Necesita Python y `openpyxl`. No subas el Excel ni el JSON generado al repositorio público.

## Verificación

```sh
node Logistica/tests/servidor.test.js
node Logistica/tests/portal-browser.test.js
node 'Portal RIM/tests/configuracion.test.js'
```

Usan hojas y perfiles simulados con datos sintéticos. El test de navegador requiere Playwright y Chromium. Comprueba importación recuperable, versiones, duplicados, permisos, finanzas, tránsito nacional real por proveedor, formulario no bloqueante, escritorio y móvil. La validación del archivo privado confirmó los conteos y la conservación exacta de sus campos originales. La autorización y prueba final con la hoja real se realizan después de publicar e importar.
