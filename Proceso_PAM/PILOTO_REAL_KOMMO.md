# Proceso PAM · Piloto privado con datos reales

**Publicación en el catálogo real:** consulta [PUBLICACION_PRODUCTOS.md](PUBLICACION_PRODUCTOS.md). Data puede insertar el producto en Productos con un selector de ubicación; las descripciones de fichas separadas o pruebas de este documento corresponden a versiones anteriores.

**Actualización para el equipo:** consulta [ACCESO_EQUIPO.md](ACCESO_EQUIPO.md) para el D.R.D. PAM/PAM VIP/Ya disponible, el acceso Google y los permisos reales. Las instrucciones de prueba privada de este documento describen la fase anterior.

Esta versión conecta la interfaz con la cuenta `rodaindustriam.kommo.com` y los cuatro embudos ya validados. Consulta leads reales y permite un pase real a Ya disponible desde PAM, con revisión explícita de los artículos.

## Instalar sobre el PAM existente

En **RIM - Proceso PAM**:

1. Reemplaza por completo `Código.gs`, `PerfilesDemo.gs` y el HTML `PAM` con las versiones de esta carpeta.
2. Crea un archivo de script **KommoReal** y copia `KommoReal.gs`.
3. Conserva `Kommo.gs`, `ConfiguracionKommo.gs` y el manifiesto con los que ya funcionaron el diagnóstico y la validación del mapa. No cambies el token ni la URL.
4. Guarda y ejecuta **activarPilotoRealPAM** desde el editor con la cuenta propietaria. La función valida otra vez la cuenta y el mapa y establece `PAM_KOMMO_REAL=SI` en las propiedades. Esta activación no cambia ninguna etapa de Kommo.
5. Actualiza la aplicación web mediante **Implementar → Administrar implementaciones → Editar → Nueva versión**. Conserva la ejecución como quien despliega y el acceso **Solo yo**. Usa la misma implementación y URL.
6. Abre la aplicación con la cuenta propietaria y recarga. Debe aparecer **Kommo conectado · Piloto privado con datos reales**.

No copies la carpeta `tests` al editor de Apps Script. No es necesario ejecutar de nuevo `inicializarProcesoPAM`: las pestañas propias necesarias se comprueban y crean automáticamente.

## Datos y funcionamiento

- D.R.D. consulta PAM, PAM VIP, Procesando y Ya disponible de Elieska, Yuliana, Jason y Neiger. Keicson no se incluye porque no aparece en el mapa real validado.
- Un lead nuevo aparece como cliente pendiente de registrar una pieza. No se inventa un producto ni una cantidad y no se crea una solicitud vacía en Sheets.
- **Registrar pieza** carga la vinculación real del lead. El propietario también puede usar Nueva solicitud y buscar por nombre, asesora, ID o enlace del lead dentro del circuito cargado.
- Al seleccionar el lead se consultan su contacto principal y, cuando existe una única empresa asociada, su razón social. Se completan cliente, teléfono disponible, asesora según el embudo, IDs, prioridad y etapa. La pieza, especificaciones y cantidad se escriben manualmente.
- El servidor vuelve a consultar y validar la vinculación al guardar. No confía en un cliente, teléfono, embudo o prioridad manipulados desde el navegador. La nota de Kommo no se lee ni se interpreta.
- **Agregar pieza** permite registrar más artículos para el mismo lead.
- Procura registra proveedor y costo con el directorio de Compras. Data prepara la ficha y sus precios; los precios de detal mantienen las fórmulas de Productos.
- El tablero se vuelve a consultar aproximadamente cada 15 segundos cuando está visible, sin ventanas de edición abiertas ni un envío en curso. El tiempo de respuesta de Kommo puede alargar el intervalo efectivo. Actualizar permite consultar manualmente.

El tablero muestra inicialmente el nombre del lead. Al registrar la pieza se resuelve el cliente con su contacto/empresa. Si no hay contacto principal identificable, no se elige arbitrariamente entre varios contactos ni se inventa un teléfono.

## Alcance de acceso en esta fase

Este piloto real es **solo para la cuenta propietaria que despliega PAM**. El servidor comprueba la identidad Google y no acepta el rol elegido en el navegador como autorización. El selector de perfiles simulados se oculta y la cuenta propietaria tiene acceso al recorrido completo de Ventas, Procura y Data para verificarlo.

No es todavía el despliegue del equipo: faltan la asignación de correos/identidades reales a sus perfiles y la sesión central del Portal RIM. Mantén **Solo yo** mientras se realiza esa integración.

## Pase real a Ya disponible

1. Registra todos los artículos que espera el lead.
2. Completa Procura y guarda las fichas de Data para cada uno.
3. Comprueba que los códigos oficiales de esos productos ya estén publicados en **Productos** del catálogo de Ventas.
4. Pulsa **Mover a Ya disponible**, revisa el cliente y el listado de artículos, marca la confirmación y pulsa **Confirmar pase en Kommo**.

**Guardar ficha PAM no publica automáticamente en Productos.** Esta versión conserva la publicación actual del equipo de Data y solo consulta ese catálogo para comprobar los códigos antes del pase. No añade, sobrescribe ni reordena productos de Ventas.

El servidor comprueba todos los artículos registrados del lead, sus fichas y envíos pendientes, y vuelve a leer la etapa y el embudo antes del cambio. El único PATCH permitido cambia `status_id` al ID de Ya disponible del mismo embudo. No cambia el responsable, contactos, importe, notas ni embudo.

Si el lead salió del circuito o cambió de embudo, no se modifica desde una solicitud antigua. Si Kommo aplicó el pase y se perdió la respuesta, se consulta su estado para reconciliar sin emitir otro PATCH automáticamente. Un reintento sobre un pase ya confirmado no vuelve a mover al cliente. Si ese cliente regresó a PAM después de un pase confirmado, se requiere revisar su nueva gestión.

Los pases sin confirmar quedan registrados en `PAM_Kommo_Pases`; el panel ofrece **Revisar / reintentar pase** cuando corresponde. La confirmación humana incluye comprobar que no haya artículos sin registrar: el sistema no puede deducir necesidades que no se hayan escrito en D.R.D.

## Pestañas y separación de pruebas

- `PAM_Solicitudes`, `PAM_Eventos` y `PAM_Operaciones` conservan su esquema. Las solicitudes reales se identifican con `ORIGEN=KOMMO`; las demo no se presentan ni modifican desde el piloto real.
- `PAM_Catalogo_Fichas`: fichas preparadas con datos reales de este piloto. Mantiene el formato de 19 columnas y las fórmulas de detal, separado del catálogo demo.
- `PAM_Kommo_Pases`: clave, lead, embudo, etapa de origen, destino, resultado, fecha y autor del pase. Se crea al iniciar un pase y se validan sus encabezados.
- `PAM_Catalogo_Prueba` y sus datos se conservan. No se migran a Productos ni se presentan como fichas reales.
- Los archivos y las pestañas de Ventas y Compras no se modifican.

Para volver al modo demo, ejecuta **desactivarPilotoRealPAM** y recarga la interfaz. Los registros de ambos modos se conservan separados en la visualización; desactivar el piloto no revierte movimientos ya hechos en Kommo.

## Verificación

Se probó con API y Sheets simulados: carga de leads y contactos, empresa asociada, metadatos manipulados, datos demo separados, varios artículos por cliente, proveedor autorizado, fórmulas, publicación de fichas, código ausente del catálogo real, cambio de embudo, identidad ajena, confirmación obligatoria, respuesta perdida después del PATCH e idempotencia. El recorrido completo de interfaz pasó en navegador a 1440, 1024, 390 y 320 píxeles. También pasó la regresión del modo demo.

Prueba de servidor reproducible, sin token ni conexiones reales, desde la raíz del repositorio con Node 18 o posterior:

```sh
node Proceso_PAM/tests/kommo-real.test.js
```

La primera carga y el primer pase contra la cuenta real se realizan al instalar esta versión. El entorno de desarrollo no dispone del token privado de la cuenta.

Referencias oficiales: [consulta de leads](https://developers.kommo.com/reference/leads-list), [lectura del lead](https://developers.kommo.com/reference/getting-a-lead-by-its-id), [contacto](https://developers.kommo.com/reference/get-contact), [empresa](https://developers.kommo.com/reference/get-company), [actualización de un lead](https://developers.kommo.com/reference/updating-single-lead).
