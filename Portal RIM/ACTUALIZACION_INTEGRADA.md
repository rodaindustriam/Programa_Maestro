# Portal RIM · Cabecera única y precarga inicial

Esta actualización utiliza las mismas implementaciones, URL, usuarios y secretos que ya funcionan. No crea otro proyecto, no cambia los datos ni requiere repetir la configuración de Google o Kommo.

## Corrección de cargas interrumpidas de Compras

Si el Portal y los módulos ya están instalados, actualiza únicamente estos cuatro archivos:

1. **Maestro de Compras:** `Compras.html` y `PortalIntegrado.html` (archivo HTML **PortalIntegrado** en Apps Script).
2. Publica una **Nueva versión de la implementación existente de Compras**.
3. **Portal RIM:** `Portal.html` y `ConexionModulos.gs`.
4. Publica una **Nueva versión de la implementación existente del Portal** y recarga el Portal.

Conserva las URL, propiedades, secretos y permisos actuales. Esta corrección mantiene el diseño del HTML proporcionado por el usuario; cambia la recuperación de carga. No requiere actualizar Ventas ni PAM.

Compras limita sus lecturas iniciales a 30 segundos para que una respuesta perdida no deje una consulta ocupada indefinidamente. Dentro del Portal, recupera hasta tres fallos de validación inicial de sesión (sin reintentar una sesión vencida), y reintenta hasta tres veces las consultas fallidas de pedidos, proveedores y comentarios. Reutiliza los recursos que ya llegaron y estos reintentos funcionan también con el módulo oculto. Nunca se reenvían automáticamente escrituras de negocio.

La confirmación del módulo tiene un límite de respuesta de 20 segundos y se reintenta sin quedar bloqueada por un callback perdido. Se descartan respuestas antiguas. El estado central **LISTO** no puede retroceder por una notificación **ERROR** que llegue tarde.

El Portal sigue consultando después de una interrupción temporal de la consulta de progreso. Si el módulo informa un error durante 30 segundos, no abre en 90 segundos o no completa los datos en 150 segundos, reabre únicamente esa aplicación con un pase nuevo. Hay un máximo de dos reaperturas automáticas; después muestra el fallo y permite un reintento manual. Las aplicaciones ya listas conservan sus marcos y su estado. El 100% se muestra únicamente cuando todas las consultas requeridas se confirman.

## Instalar primero en los módulos

En cada proyecto, reemplaza los siguientes archivos con los de su propia carpeta:

| Proyecto | Reemplazar | Crear archivo HTML |
| --- | --- | --- |
| Maestro de Ventas | `PortalSesion.gs` y `Index.html` | **PortalIntegrado** con el contenido de `Maestro_de_Ventas/PortalIntegrado.html` |
| Maestro de Compras | `PortalSesion.gs` y `Compras.html` | **PortalIntegrado** con el contenido de `Maestro_de_Compras/PortalIntegrado.html` |
| Proceso PAM | `PortalSesion.gs` y `PAM.html` | **PortalIntegrado** con el contenido de `Proceso_PAM/PortalIntegrado.html` |

El nombre del nuevo archivo HTML en Apps Script es **PortalIntegrado**; el editor agrega `.html`. No es un nuevo archivo `.gs`. Las copias de `PortalSesion.gs` pertenecen a sus respectivos módulos; conserva esa correspondencia.

Publica **Nueva versión** de cada implementación existente, conservando sus URL, ejecución como propietario y acceso **Cualquier usuario**. No necesitas modificar `Código.gs`, directorios de usuarios, la hoja central o los secretos para esta actualización.

## Actualizar después el Portal

En el proyecto **RIM - Portal RIM**, reemplaza:

- `ConexionModulos.gs`
- el HTML **Portal** con `Portal.html`

Publica **Nueva versión** de la implementación actual del Portal, manteniendo la misma URL y configuración. `index.html` es la copia de respaldo para navegador; no se instala como otro HTML de Apps Script.

Es importante publicar primero los módulos: el nuevo Portal espera confirmaciones de carga que las versiones anteriores no enviaban. Si aparece «Carga pendiente», comprueba que creaste **PortalIntegrado** y publicaste la nueva versión de ese módulo.

## Comportamiento

Al entrar al Portal se abren en paralelo las aplicaciones disponibles para ese usuario. El engranaje y el porcentaje reflejan etapas confirmadas: apertura, conexión del módulo y recepción de sus datos principales. El porcentaje no representa bytes descargados ni avanza con un temporizador simulado.

La navegación se habilita al completar los datos iniciales de todas las aplicaciones disponibles:

- Ventas: sesión validada, catálogo dibujado y seguimiento recibido.
- Compras: pedidos, proveedores y comentarios recibidos y procesados.
- PAM: tablero, perfiles, proveedores permitidos y datos de Kommo recibidos y dibujados.

Una consulta fallida no cuenta como carga completa. «Reintentar carga pendiente» recarga únicamente las aplicaciones pendientes y conserva las que ya están listas. Si una aplicación no confirma su carga, se intenta recuperar sólo esa aplicación dentro de los límites descritos arriba; no se fuerza el 100%.

Una vez preparado, el Portal conserva las interfaces abiertas. Cambiar de icono no vuelve a iniciar la aplicación ni exige otro login. Siguen funcionando las actualizaciones en vivo y las consultas bajo demanda, como abrir un historial o preparar una ficha.

En la vista integrada hay una sola cabecera gris: muestra el nombre de la aplicación, la ruta, Aplicaciones, Reabrir, Abrir en pestaña y el perfil. Se retiran las cabeceras y presentaciones repetidas de los módulos. Los controles de Ventas, las secciones y avisos de Compras y las acciones de PAM se conservan en barras compactas. El área de trabajo ocupa el espacio restante sin borde de página anidada.

«Abrir en pestaña» conserva la presentación independiente del módulo. «Reabrir» vuelve a cargar la aplicación activa y espera sus nuevos datos. Como antes, recargar puede descartar cambios aún no guardados.

Compras también conserva en memoria los indicadores y envíos locales cuando el navegador bloquea el almacenamiento del iframe; ese bloqueo ya no interrumpe el procesamiento de los datos iniciales. Los permisos y la validación de sesión siguen en el servidor.

## Validación

- `node 'Portal RIM/tests/preload-recovery.test.js'`: sesión inicial interrumpida, lectura sin respuesta, comentarios fallidos, notificación perdida y tardía, consulta de progreso interrumpida, reapertura selectiva, límite de reintentos y conservación de Ventas/PAM.
- `node 'Portal RIM/tests/sso.test.js'`: accesos y pases de un uso, aislamiento del progreso por sesión, carga pendiente/lista, presentación integrada/independiente y cierre central.
- `node 'Portal RIM/tests/browser.test.js'`: datos retrasados sin 100% anticipado, error y reintento selectivo, una sola cabecera, controles conservados, cambio entre módulos sin recarga, almacenamiento bloqueado y tamaños móviles.
- `node Proceso_PAM/tests/kommo-real.test.js`: flujo y permisos de PAM.

Las pruebas usan servicios simulados. Tras publicar, vuelve a cargar el Portal y verifica el recorrido con tus implementaciones reales.
